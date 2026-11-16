package com.mindful.wellness.ai.provider;

import com.mindful.wellness.ai.model.ConversationContext;
import com.mindful.wellness.ai.model.LlmMessage;
import com.mindful.wellness.dto.MoodAnalysisResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Resilient, empathetic, context-aware fallback provider.
 *
 * Ensures that if external AI services (Groq, Gemini) experience an outage, network timeout,
 * or missing API key, the student is ALWAYS met with compassionate, multi-turn aware,
 * clinically sound mental health support rather than robotic repetition.
 */
@Slf4j
@Component("fallbackCompanionProvider")
public class FallbackCompanionProvider implements AiProvider {

    private static final Pattern GREETING_PATTERN = Pattern.compile(
            "^(hi+|hello+|hey+|heyy+|hola|namaste|good\\s+(morning|afternoon|evening|day)|howdy|sup|what'?s\\s*up|how\\s+are\\s+you).*$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern ACK_PATTERN = Pattern.compile(
            "^(thanks|thank\\s+you|thx|ok|okay|k|alright|got\\s+it|understood|sure|will\\s+do|i\\s+will|cool|feeling\\s+better|that\\s+helps|i\\s+feel\\s+better).*$",
            Pattern.CASE_INSENSITIVE
    );

    @Override
    public String generateCompanionReply(ConversationContext context) {
        String rawMessage = context.getLatestUserMessage() != null ? context.getLatestUserMessage().trim() : "";
        String lowerMessage = rawMessage.toLowerCase();
        String studentName = (context.getUserName() != null && !context.getUserName().isBlank())
                ? context.getUserName() : "";
        String greetingPrefix = !studentName.isBlank() ? "Hi " + studentName + ", " : "";

        LlmMessage lastAssistantMsg = getLastAssistantMessage(context);
        String lastAssistantText = (lastAssistantMsg != null && lastAssistantMsg.getContent() != null)
                ? lastAssistantMsg.getContent().toLowerCase() : "";

        // ── 1. MULTI-TURN CONTEXT: User answering bot's previous question ─────
        // Case A: Bot previously asked "Which assignment or subject is giving you the most stress?"
        if (lastAssistantText.contains("which assignment or subject")
                || lastAssistantText.contains("break it down together")
                || lastAssistantText.contains("subject is giving you")) {

            String subject = cleanSubjectName(rawMessage);
            return (studentName.isBlank() ? "" : studentName + ", ") +
                    "**" + subject + "** can be truly intimidating, especially when exam pressure or heavy problem sets pile up. 📚\n\n" +
                    "When we look at an entire course or difficult concepts like that, our brain triggers a panic response because it feels like an insurmountable mountain.\n\n" +
                    "Let's make this manageable right now without exhausting yourself:\n" +
                    "1. **Set aside the entire syllabus:** Choose just **one specific chapter or problem type** for today. Just one.\n" +
                    "2. **The 15-Minute Rule:** Work through a single solved example or concept for 15 minutes, then pause for a 5-minute break.\n" +
                    "3. **Remember:** Your ability to navigate " + subject + " on any single exam does not measure your intelligence, your capability, or your worth as a person.\n\n" +
                    "Which specific unit or chapter in " + subject + " feels like the hardest hurdle for you right now? Or what date is your exam?";
        }

        // Case B: Bot previously asked about sleep issues
        if (lastAssistantText.contains("trouble falling asleep") || lastAssistantText.contains("mind running through worries")) {
            return greetingPrefix + "racing thoughts at night can be deeply draining because your body wants to rest, but your mind is stuck in overdrive. 🌙\n\n" +
                    "When sleep feels elusive, here is a gentle reset:\n" +
                    "• If you have been tossing for over 20 minutes, get out of bed. Sit in dim lighting and read something gentle until your eyelids feel heavy.\n" +
                    "• Try the **4-7-8 rhythm**: Inhale for 4 seconds, hold gently for 7, exhale completely for 8.\n" +
                    "• Write down tomorrow's worries on a notepad to tell your mind: *'It is written down; we can handle it in the morning.'*\n\n" +
                    "Would you like to try a short 2-minute relaxation exercise with me right now?";
        }

        // ── 2. GREETINGS & CHECK-INS ─────────────────────────────────────────
        if (isGreeting(lowerMessage)) {
            boolean isFirstTurn = context.getHistory() == null || context.getHistory().size() <= 2;
            if (isFirstTurn) {
                return (studentName.isBlank() ? "Hello! " : "Hi " + studentName + "! ") +
                        "🌿 It's wonderful to connect with you.\n\n" +
                        "I'm MindBot, your safe and confidential wellness companion. How has your day been going so far, or what's on your mind right now? " +
                        "Whether you're feeling stressed, happy, or just need a calm space to reflect, I'm right here with you.";
            } else {
                return (studentName.isBlank() ? "Hello again! " : "Hi " + studentName + "! ") +
                        "🌿 I'm right here listening. What's on your mind or how are you feeling in this moment?";
            }
        }

        // ── 3. GRATITUDE / ACKNOWLEDGEMENT ──────────────────────────────────
        if (isAcknowledgement(lowerMessage)) {
            return (studentName.isBlank() ? "You're very welcome. " : "You're so welcome, " + studentName + ". ") +
                    "💚 Remember that progress comes in small, gentle steps. " +
                    "Take a deep breath and be kind to yourself today. I'm always right here whenever you want to chat or take a mindful pause.";
        }

        // ── 4. ACADEMIC STRESS & EXAMS (including typos like "sacred of failing") ─
        if (containsAny(lowerMessage,
                "exam", "exams", "study", "studying", "syllabus", "grades", "gpa", "cgpa",
                "fail", "failing", "failed", "sacred of failing", "scared of failing", "flunk",
                "backlog", "attendance", "assignment", "deadline", "submission", "midterm", "finals",
                "math", "mathematics", "calculus", "algebra", "engineering", "physics", "chemistry",
                "coding", "programming", "homework", "quiz", "test")) {
            return greetingPrefix + "university workload and exam pressure can become overwhelming so quickly. 📚\n\n" +
                    "Your worth is never defined by grades, test scores, or productivity. When things pile up, try focusing on just **one single 15-minute task** today, then take a real break.\n\n" +
                    "Which assignment or subject is giving you the most stress right now? Let's break it down together.";
        }

        // ── 5. ANXIETY / PANIC / OVERWHELM ───────────────────────────────────
        if (containsAny(lowerMessage,
                "anxious", "anxiety", "panic", "can't breathe", "racing heart",
                "scared", "terrified", "nervous", "dread", "shaking", "freaking out", "overwhelmed")) {
            return greetingPrefix + "I hear you, and it's completely okay to feel this way right now. 🌿 Anxiety can feel intensely physical and frightening, but you are safe in this moment.\n\n" +
                    "Let's try a quick grounding technique together: **Box Breathing**.\n" +
                    "1. Breathe in through your nose for **4 seconds**\n" +
                    "2. Hold your breath gently for **4 seconds**\n" +
                    "3. Exhale slowly through your mouth for **4 seconds**\n" +
                    "4. Rest for **4 seconds**\n\n" +
                    "Take one gentle breath right now. When you're ready, what's been weighing on your mind the most today?";
        }

        // ── 6. SADNESS / DEPRESSION / LONELINESS ─────────────────────────────
        if (containsAny(lowerMessage,
                "sad", "depressed", "depression", "crying", "empty", "lonely", "alone",
                "numb", "exhausted", "tired of everything", "nobody cares", "hopeless", "hurts", "crying")) {
            return greetingPrefix + "thank you for being so honest with me. Carrying heavy emotions can feel exhausting, and you don't have to carry it all alone. 💚\n\n" +
                    "Healing and balance aren't about giant leaps; tiny steps count just as much. Even stepping outside for 5 minutes of fresh air or drinking a glass of water is a victory today.\n\n" +
                    "Would you like to tell me more about what's been making you feel this way?";
        }

        // ── 7. BURNOUT / LACK OF MOTIVATION / FATIGUE ───────────────────────
        if (containsAny(lowerMessage,
                "burnout", "burnt out", "no motivation", "unmotivated", "can't focus",
                "procrastinating", "procrastination", "drained", "lazy", "stuck")) {
            return greetingPrefix + "burnout is your mind and body's way of signaling that your emotional battery is running on empty. 🔋\n\n" +
                    "When motivation drops, pushing harder usually just creates more friction. Instead of forcing hours of work, give yourself permission to do the bare minimum today without guilt.\n\n" +
                    "What is one tiny, low-pressure thing you can do for your wellbeing today, like taking a walk or listening to quiet music?";
        }

        // ── 8. RELATIONSHIPS / FAMILY / SOCIAL CONFLICTS ────────────────────
        if (containsAny(lowerMessage,
                "boyfriend", "girlfriend", "partner", "parents", "mom", "dad", "family",
                "breakup", "relationship", "fight", "argument", "intimacy", "friend", "friends")) {
            return greetingPrefix + "relationships and personal connections have such a deep impact on our emotional wellbeing. It takes courage to reflect on this.\n\n" +
                    "It's completely normal to feel confused, hurt, or unsettled when relationships hit rough patches.\n\n" +
                    "What happened recently that's been lingering in your thoughts?";
        }

        // ── 9. SLEEP ISSUES / INSOMNIA ───────────────────────────────────────
        if (containsAny(lowerMessage, "sleep", "insomnia", "awake", "nightmare", "can't sleep", "tired", "sleepy")) {
            return greetingPrefix + "sleep deprivation makes every single stressor feel twice as heavy. 🌙\n\n" +
                    "Try dimming the lights, keeping your phone away from bed, and practicing a 5-minute progressive muscle relaxation.\n\n" +
                    "Have you been having trouble falling asleep, or is your mind running through worries at night?";
        }

        // ── 10. NON-WELLNESS USE CASES ──────────────────────────────────────
        if (containsAny(lowerMessage, "write code", "solve math", "write an essay", "python code", "java code", "build a website")) {
            return "I'm here specifically to support your mental wellbeing, emotional health, and personal growth. Let's focus on how you're feeling and how your day is going.";
        }

        // ── 11. DIVERSE, ROTATING THOUGHTFUL COMPANION RESPONSES ────────────
        // Avoid robotic repetition by cycling through nuanced empathetic responses
        List<String> dynamicResponses = getEmpatheticDefaults(studentName);
        int index = Math.abs((lowerMessage.hashCode() + (context.getHistory() != null ? context.getHistory().size() : 0)) % dynamicResponses.size());
        return dynamicResponses.get(index);
    }

    private List<String> getEmpatheticDefaults(String studentName) {
        String nameRef = !studentName.isBlank() ? studentName + ", " : "";
        return Arrays.asList(
                "Thank you for sharing that with me, " + (!studentName.isBlank() ? studentName : "") + ". 🌿 " +
                        "Whatever you're experiencing right now is completely valid. " +
                        "Could you tell me a little more about what's been happening? I'm right here listening.",

                "I'm holding space for you, " + nameRef + "and I really appreciate you opening up. 💚 " +
                        "Take all the time you need. What feels like the heaviest part of this right now?",

                "I hear you, " + nameRef + "and it sounds like there is a lot on your mind today. " +
                        "Sometimes simply putting our feelings into words helps unburden our minds. " +
                        "How long have you been carrying these feelings?",

                "Thank you for checking in today. 🌿 Every thought and emotion you bring here is respected. " +
                        "What is one thing that usually brings you a bit of comfort when you're navigating moments like this?",

                "I'm here with you, " + nameRef + "without any judgment or rush. 🍃 " +
                        "Take a slow, deep breath. Whenever you're ready, tell me a bit more about how this is affecting your day."
        );
    }

    private boolean isGreeting(String text) {
        if (text == null || text.isBlank()) return false;
        return GREETING_PATTERN.matcher(text.trim()).matches();
    }

    private boolean isAcknowledgement(String text) {
        if (text == null || text.isBlank()) return false;
        return ACK_PATTERN.matcher(text.trim()).matches();
    }

    private LlmMessage getLastAssistantMessage(ConversationContext context) {
        if (context == null || context.getHistory() == null || context.getHistory().isEmpty()) {
            return null;
        }
        List<LlmMessage> history = context.getHistory();
        for (int i = history.size() - 1; i >= 0; i--) {
            LlmMessage msg = history.get(i);
            if ("assistant".equalsIgnoreCase(msg.getRole()) || "bot".equalsIgnoreCase(msg.getRole())) {
                return msg;
            }
        }
        return null;
    }

    private String cleanSubjectName(String input) {
        if (input == null || input.isBlank()) return "your subject";
        String trimmed = input.trim();
        // Capitalize words for clean display (e.g. "engineering mathematics 2" -> "Engineering Mathematics 2")
        String[] words = trimmed.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String w : words) {
            if (!w.isEmpty()) {
                sb.append(Character.toUpperCase(w.charAt(0)))
                  .append(w.substring(1).toLowerCase())
                  .append(" ");
            }
        }
        return sb.toString().trim();
    }

    @Override
    public MoodAnalysisResult analyzeMood(String messageContent, List<String> conversationContext) {
        String lower = messageContent != null ? messageContent.toLowerCase() : "";
        String mood = "NEUTRAL";
        double sentiment = 0.0;
        double intensity = 0.5;
        List<String> emotions = new ArrayList<>();
        List<String> risks = new ArrayList<>();

        if (containsAny(lower, "happy", "great", "good", "excited", "grateful", "joy", "proud")) {
            mood = "HAPPY";
            sentiment = 0.7;
            emotions.add("optimism");
            emotions.add("gratitude");
        } else if (containsAny(lower, "calm", "peace", "relaxed", "fine", "okay")) {
            mood = "CALM";
            sentiment = 0.4;
            emotions.add("calmness");
        } else if (containsAny(lower, "hopeless", "no hope", "no point", "giving up", "pointless", "futile", "despairing", "desperate")) {
            mood = "HOPELESS";
            sentiment = -0.7;
            intensity = 0.85;
            emotions.add("despair");
            emotions.add("hopelessness");
            risks.add("hopelessness");
        } else if (containsAny(lower, "overwhelmed", "stressed", "too much", "can't cope", "drowning", "buried", "swamped")) {
            mood = "OVERWHELMED";
            sentiment = -0.55;
            intensity = 0.8;
            emotions.add("overwhelmed");
            emotions.add("stress");
        } else if (containsAny(lower, "anxious", "worry", "nervous", "scared", "fear", "panic", "tense", "uneasy", "sacred")) {
            mood = "ANXIOUS";
            sentiment = -0.5;
            intensity = 0.75;
            emotions.add("anxiety");
            emotions.add("worry");
        } else if (containsAny(lower, "sad", "crying", "depress", "hurt", "grief", "down", "low", "unhappy", "miserable")) {
            mood = "SAD";
            sentiment = -0.6;
            intensity = 0.75;
            emotions.add("sadness");
        } else if (containsAny(lower, "angry", "furious", "mad", "livid", "outraged")) {
            mood = "ANGRY";
            sentiment = -0.6;
            intensity = 0.75;
            emotions.add("anger");
        } else if (containsAny(lower, "frustrated", "irritated", "annoyed", "stuck", "fed up")) {
            mood = "FRUSTRATED";
            sentiment = -0.4;
            intensity = 0.7;
            emotions.add("frustration");
        }

        return MoodAnalysisResult.builder()
                .mood(mood)
                .moodIntensity(BigDecimal.valueOf(intensity))
                .sentimentScore(BigDecimal.valueOf(sentiment))
                .dominantEmotions(emotions)
                .riskIndicators(risks)
                .confidence(BigDecimal.valueOf(0.70))
                .rationale("Rule-based psychological assessment fallback")
                .build();
    }

    @Override
    public String generateReportJson(String userName, String conversationSummary, String detectedSeverity) {
        String name = (userName != null && !userName.isBlank()) ? userName : "Student";
        String severity = (detectedSeverity != null) ? detectedSeverity : "MODERATE";

        int wellnessScore = switch (severity) {
            case "MINIMAL" -> 85;
            case "LOW" -> 72;
            case "HIGH" -> 40;
            case "SEVERE" -> 25;
            default -> 58;
        };

        boolean referral = "HIGH".equals(severity) || "SEVERE".equals(severity);

        return String.format("""
                {
                  "conditionPoints": [
                    "Active participation in self-reflection and dialogue",
                    "Emotional awareness of current situational stressors",
                    "Willingness to explore healthy coping strategies",
                    "Identification of recent emotional shifts and tension",
                    "Baseline cognitive resilience demonstrated"
                  ],
                  "recommendedExercises": [
                    "Box Breathing: 4-4-4-4 rhythm for acute tension relief",
                    "Daily 15-minute nature walk without screen distractions",
                    "5-4-3-2-1 Sensory Grounding exercise during distress",
                    "Structured journaling: 3 things you handled well today",
                    "Progressive muscle relaxation prior to bedtime"
                  ],
                  "recommendedMeditations": [
                    "Loving-kindness meditation for self-compassion",
                    "Body scan meditation for physical tension release",
                    "Mindful breathing for mental clarity",
                    "Guided grounding meditation for anxiety relief",
                    "Evening gratitude wind-down"
                  ],
                  "conclusion": "%s completed a thoughtful mental wellness session. Continuing regular check-ins and structured self-care routines will help build sustainable wellbeing.",
                  "wellnessScore": %d,
                  "counsellorReferralSuggested": %b
                }
                """, name, wellnessScore, referral);
    }

    private boolean containsAny(String text, String... words) {
        if (text == null) return false;
        for (String w : words) {
            if (text.contains(w)) return true;
        }
        return false;
    }

    @Override
    public boolean isAvailable() {
        return true; // Always operational
    }

    @Override
    public String getProviderName() {
        return "ClinicalRuleBasedFallback";
    }
}
