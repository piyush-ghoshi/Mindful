package com.mindful.wellness.ai.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.mindful.wellness.ai.model.ConversationContext;
import com.mindful.wellness.ai.model.LlmMessage;
import com.mindful.wellness.dto.MoodAnalysisResult;
import lombok.extern.slf4j.Slf4j;
import okhttp3.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Secondary high-performance AI Provider utilizing Google Gemini (gemini-1.5-flash / gemini-2.0-flash).
 * Uses Google's OpenAI-compatible chat completions endpoint.
 * Free tier available at https://aistudio.google.com
 */
@Slf4j
@Component("geminiAiProvider")
public class GeminiAiProvider implements AiProvider {

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/openai/chat/completions}")
    private String apiUrl;

    @Value("${gemini.api.model:gemini-2.5-flash}")
    private String model;

    @Value("${gemini.api.max-tokens:1024}")
    private int maxTokens;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private final OkHttpClient httpClient = new OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .writeTimeout(15, TimeUnit.SECONDS)
            .build();

    private static final MediaType JSON = MediaType.get("application/json; charset=utf-8");

    private static final String SYSTEM_PROMPT_TEMPLATE = """
            You are MindBot, an empathetic, supportive, and conversational mental wellness AI companion on the Mindful platform.
            You are speaking with university students to provide emotional support, active listening, mindfulness guidance, and healthy coping reflections.

            STUDENT PROFILE:
            - Name: %s
            - Detected Mood / State: %s
            - Recent Severity / Risk: %s

            CONVERSATION GUIDELINES:
            - Tone: Warm, grounded, compassionate, and non-judgmental. Talk like a caring, attentive friend.
            - Greet the user naturally and refer to them by their first name when appropriate.
            - Active Listening: Acknowledge and validate their emotional experience before offering suggestions.
            - Topics: You must welcome and empathetically discuss academic stress, burnout, grief, loneliness, sexual health, relationship conflicts, and emotional overwhelm. Treat these as valid wellness concerns.
            - Scope: If the student attempts to use you for non-wellness tasks (like coding assistance, math homework, or unrelated essays), politely reply:
              "I'm here to support your mental wellbeing and emotional health. Let's focus on how you're feeling and doing today."
            - Length: Keep responses conversational and concise (typically 80-150 words). Avoid overwhelming walls of text. Always end with an open, caring question or reflection to invite connection.

            CLINICAL BOUNDARIES:
            - NEVER diagnose clinical conditions (e.g. "You have major depressive disorder").
            - NEVER prescribe medications or alter medical treatment plans.
            - NEVER claim to replace a licensed psychiatrist, psychologist, or professional counsellor.
            - If in doubt, encourage connecting with trusted campus counselors or support networks.
            """;

    @Override
    public String generateCompanionReply(ConversationContext context) {
        if (!isAvailable()) {
            return null;
        }

        try {
            ArrayNode messages = objectMapper.createArrayNode();

            String studentName = (context.getUserName() != null && !context.getUserName().isBlank())
                    ? context.getUserName() : "Student";
            String moodState = (context.getCurrentMood() != null) ? context.getCurrentMood() : "Neutral";
            String severity = (context.getDetectedSeverity() != null) ? context.getDetectedSeverity() : "NORMAL";

            String systemPrompt = String.format(SYSTEM_PROMPT_TEMPLATE, studentName, moodState, severity);

            ObjectNode systemMsg = objectMapper.createObjectNode();
            systemMsg.put("role", "system");
            systemMsg.put("content", systemPrompt);
            messages.add(systemMsg);

            // Append conversational history (up to last 10 messages)
            List<LlmMessage> history = context.getHistory();
            int startIndex = Math.max(0, history.size() - 10);
            for (int i = startIndex; i < history.size(); i++) {
                LlmMessage msg = history.get(i);
                ObjectNode msgNode = objectMapper.createObjectNode();
                msgNode.put("role", msg.getRole());
                msgNode.put("content", msg.getContent());
                messages.add(msgNode);
            }

            // Append current user message
            ObjectNode currentMsg = objectMapper.createObjectNode();
            currentMsg.put("role", "user");
            currentMsg.put("content", context.getLatestUserMessage());
            messages.add(currentMsg);

            return executeChatCompletion(messages, 0.7, 0.9);

        } catch (Exception e) {
            log.error("Gemini generateCompanionReply failed: {}", e.getMessage());
            return null;
        }
    }

    @Override
    public MoodAnalysisResult analyzeMood(String messageContent, List<String> conversationContext) {
        if (!isAvailable()) {
            return null;
        }

        String contextStr = (conversationContext != null && !conversationContext.isEmpty())
                ? String.join(" | ", conversationContext)
                : "No prior context";

        String prompt = String.format("""
                Analyze the following message for mood and mental health indicators.

                User message: "%s"
                Recent conversation context: %s

                Perform an emotional and psychological assessment. Return ONLY valid JSON (no markdown, no preamble):
                {
                  "mood": "SAD|HAPPY|ANXIOUS|ANGRY|OVERWHELMED|HOPELESS|CALM|NEUTRAL|FRUSTRATED|HOPEFUL",
                  "moodIntensity": 0.75,
                  "sentimentScore": -0.6,
                  "dominantEmotions": ["sadness", "fatigue", "worry"],
                  "riskIndicators": ["hopelessness", "isolation"],
                  "confidence": 0.85,
                  "rationale": "Brief explanation of the assessment"
                }

                Requirements:
                - mood: Choose the single dominant mood from the listed options.
                - moodIntensity: 0.0 (very mild) to 1.0 (overwhelming).
                - sentimentScore: -1.0 (extremely negative) to +1.0 (extremely positive).
                - dominantEmotions: 2 to 4 specific emotional descriptors.
                - riskIndicators: empty list if none, or specific flags like "suicidal_ideation", "hopelessness", "severe_isolation".
                """, messageContent, contextStr);

        try {
            ArrayNode messages = objectMapper.createArrayNode();
            ObjectNode userMsg = objectMapper.createObjectNode();
            userMsg.put("role", "user");
            userMsg.put("content", prompt);
            messages.add(userMsg);

            String raw = executeChatCompletion(messages, 0.2, 0.5);
            if (raw == null) return null;

            String json = extractJson(raw);
            if (json == null) return null;

            JsonNode node = objectMapper.readTree(json);
            List<String> emotions = new ArrayList<>();
            if (node.has("dominantEmotions") && node.get("dominantEmotions").isArray()) {
                node.get("dominantEmotions").forEach(e -> emotions.add(e.asText()));
            }

            List<String> risks = new ArrayList<>();
            if (node.has("riskIndicators") && node.get("riskIndicators").isArray()) {
                node.get("riskIndicators").forEach(r -> risks.add(r.asText()));
            }

            return MoodAnalysisResult.builder()
                    .mood(node.path("mood").asText("NEUTRAL"))
                    .moodIntensity(BigDecimal.valueOf(node.path("moodIntensity").asDouble(0.5)))
                    .sentimentScore(BigDecimal.valueOf(node.path("sentimentScore").asDouble(0.0)))
                    .dominantEmotions(emotions)
                    .riskIndicators(risks)
                    .confidence(BigDecimal.valueOf(node.path("confidence").asDouble(0.75)))
                    .rationale(node.path("rationale").asText("Analyzed via Gemini"))
                    .build();

        } catch (Exception e) {
            log.warn("Gemini mood analysis failed: {}", e.getMessage());
            return null;
        }
    }

    @Override
    public String generateReportJson(String userName, String conversationSummary, String detectedSeverity) {
        if (!isAvailable()) {
            return null;
        }

        String prompt = String.format("""
                Generate a structured clinical wellness report based on the following conversation summary.
                Student Name: %s
                Session Summary: %s
                Detected Severity: %s

                Return ONLY valid JSON matching this exact structure (no markdown, no preamble):
                {
                  "conditionPoints": [
                    "Point 1 summarizing emotional state",
                    "Point 2 summarizing coping mechanisms",
                    "Point 3 summarizing stressors",
                    "Point 4 summarizing positive resilience factors",
                    "Point 5 summarizing social or academic context"
                  ],
                  "recommendedExercises": [
                    "Exercise 1 with instructions",
                    "Exercise 2 with instructions",
                    "Exercise 3 with instructions",
                    "Exercise 4 with instructions",
                    "Exercise 5 with instructions"
                  ],
                  "recommendedMeditations": [
                    "Meditation title and practice 1",
                    "Meditation title and practice 2",
                    "Meditation title and practice 3",
                    "Meditation title and practice 4",
                    "Meditation title and practice 5"
                  ],
                  "conclusion": "Professional, compassionate closing assessment of the student's current state and trajectory.",
                  "wellnessScore": 72,
                  "counsellorReferralSuggested": false
                }
                """, userName, conversationSummary, detectedSeverity);

        try {
            ArrayNode messages = objectMapper.createArrayNode();
            ObjectNode userMsg = objectMapper.createObjectNode();
            userMsg.put("role", "user");
            userMsg.put("content", prompt);
            messages.add(userMsg);

            String raw = executeChatCompletion(messages, 0.4, 0.7);
            return extractJson(raw);
        } catch (Exception e) {
            log.warn("Gemini report generation failed: {}", e.getMessage());
            return null;
        }
    }

    private String executeChatCompletion(ArrayNode messages, double temperature, double topP) {
        String primaryResult = executeWithModel(model, messages, temperature, topP);
        if (primaryResult != null) {
            return primaryResult;
        }
        // Fallback if configured model is retired/unavailable on the API tier
        if (!"gemini-2.0-flash".equalsIgnoreCase(model)) {
            return executeWithModel("gemini-2.0-flash", messages, temperature, topP);
        }
        return null;
    }

    private String executeWithModel(String targetModel, ArrayNode messages, double temperature, double topP) {
        try {
            ObjectNode requestBody = objectMapper.createObjectNode();
            requestBody.put("model", targetModel);
            requestBody.set("messages", messages);
            requestBody.put("max_tokens", maxTokens);
            requestBody.put("temperature", temperature);
            requestBody.put("top_p", topP);

            String bodyJson = objectMapper.writeValueAsString(requestBody);

            Request request = new Request.Builder()
                    .url(apiUrl)
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .post(RequestBody.create(bodyJson, JSON))
                    .build();

            try (Response response = httpClient.newCall(request).execute()) {
                if (!response.isSuccessful()) {
                    String errBody = response.body() != null ? response.body().string() : "no body";
                    log.error("Gemini ({}) HTTP error {}: {}", targetModel, response.code(), errBody);
                    return null;
                }

                String responseBody = response.body().string();
                JsonNode root = objectMapper.readTree(responseBody);
                JsonNode choices = root.path("choices");
                if (choices.isArray() && !choices.isEmpty()) {
                    JsonNode msg = choices.get(0).path("message").path("content");
                    if (!msg.isMissingNode()) {
                        return msg.asText();
                    }
                }
                return null;
            }

        } catch (Exception e) {
            log.error("Gemini ({}) execution failed: {}", targetModel, e.getMessage());
            return null;
        }
    }

    private String extractJson(String raw) {
        if (raw == null) return null;
        String trimmed = raw.trim();

        if (trimmed.startsWith("```json")) {
            int start = trimmed.indexOf('{');
            int end = trimmed.lastIndexOf('}');
            if (start != -1 && end != -1 && end > start) {
                return trimmed.substring(start, end + 1);
            }
        }

        int start = trimmed.indexOf('{');
        int end = trimmed.lastIndexOf('}');
        if (start != -1 && end != -1 && end > start) {
            return trimmed.substring(start, end + 1);
        }

        return null;
    }

    @Override
    public boolean isAvailable() {
        return apiKey != null && !apiKey.trim().isEmpty() && !apiKey.startsWith("AIzaSy_placeholder");
    }

    @Override
    public String getProviderName() {
        return "Gemini-" + model;
    }
}

