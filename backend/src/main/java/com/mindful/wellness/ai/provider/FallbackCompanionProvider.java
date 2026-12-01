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
 * Resilient, empathetic, multi-turn context-aware companion fallback engine.
 *
 * Ensures that if external AI services (Groq, Gemini) are unavailable or unconfigured,
 * students receive genuinely attentive, context-aware responses that remember prior turns,
 * understand typos/natural phrasing, distinguish between exam failure vs pre-exam stress,
 * and never repeat identical canned messages.
 */
@Slf4j
@Component("fallbackCompanionProvider")
public class FallbackCompanionProvider implements AiProvider {

    private static final Pattern PURE_GREETING_PATTERN = Pattern.compile(
            "^(hi+|hello+|hey+|heyy+|hola|namaste|good\\s+(morning|afternoon|evening|day)|howdy|sup|what'?s\\s*up|how\\s+are\\s+you)[\\s!.,?]*$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern ACK_PATTERN = Pattern.compile(
            "^(thanks|thank\\s+you|thx|ok|okay|k|alright|got\\s+it|understood|sure|will\\s+do|i\\s+will|cool|feeling\\s+better|that\\s+helps|i\\s+feel\\s+better|yes|yeah|yep|nope|no)[\\s!.,?]*$",
            Pattern.CASE_INSENSITIVE
    );

    @Override
    public String generateCompanionReply(ConversationContext context) {
        String rawMessage = context.getLatestUserMessage() != null ? context.getLatestUserMessage().trim() : "";
        String lowerMessage = rawMessage.toLowerCase();
        String studentName = (context.getUserName() != null && !context.getUserName().isBlank())
                ? context.getUserName() : "";
        String greetingPrefix = !studentName.isBlank() ? "Hi " + studentName + ", " : "";
        String nameComma = !studentName.isBlank() ? studentName + ", " : "";

        LlmMessage lastAssistantMsg = getLastAssistantMessage(context);
        String lastAssistantText = (lastAssistantMsg != null && lastAssistantMsg.getContent() != null)
                ? lastAssistantMsg.getContent().toLowerCase() : "";

        // ── 1. MULTI-TURN CONTEXT: User answering MindBot's previous question ──
        if (lastAssistantText.contains("which exam or subject")
                || lastAssistantText.contains("which assignment or subject")
                || lastAssistantText.contains("break it down together")
                || lastAssistantText.contains("subject is giving you")) {
            // Only treat as a subject answer if the user didn't switch to an unrelated greeting/question
            if (!isPureGreeting(lowerMessage) && !isMetaBotQuestion(lowerMessage) && rawMessage.length() <= 100) {
                String subject = cleanSubjectName(rawMessage);
                boolean priorFailure = historyMentionsAny(context, "fail", "failed", "failing", "backlog", "flunk");
                if (priorFailure) {
                    return nameComma + "thank you for sharing that it's **" + subject + "**. Many engineering and university students hit a real wall with courses like " + subject + " — it is a genuinely tough subject, not a reflection of your worth or potential. 💚\n\n" +
                            "Right now, failing an exam can trigger a wave of guilt, panic about what comes next, or fear of disappointing people around you.\n\n" +
                            "What part feels heaviest for you in this moment?\n" +
                            "1. **Managing the emotional shock or family expectations**\n" +
                            "2. **Feeling overwhelmed about clearing " + subject + " in a re-exam or next attempt**\n\n" +
                            "Take a slow breath — we can talk through whichever part is hurting most right now.";
                }
                return nameComma + "**" + subject + "** can feel truly intimidating when exam pressure and problem sets pile up. 📚\n\n" +
                        "When we stare at an entire syllabus like " + subject + ", our brain treats it like an impossible mountain.\n\n" +
                        "Let's shrink it down gently without burning yourself out:\n" +
                        "1. **Set aside the whole syllabus:** Pick just **one single concept or solved example** for today.\n" +
                        "2. **The 15-Minute Rule:** Spend 15 calm minutes reviewing just that one piece, then step away for a real 5-minute break.\n\n" +
                        "Which specific topic in " + subject + " feels hardest right now, or when is your exam?";
            }
        }

        if (lastAssistantText.contains("trouble falling asleep") || lastAssistantText.contains("mind running through worries")) {
            return greetingPrefix + "racing thoughts at night are deeply exhausting because your body craves rest while your mind keeps replaying worries. 🌙\n\n" +
                    "A gentle reset you can try tonight:\n" +
                    "• Try the **4-7-8 breath**: inhale for 4s, hold gently for 7s, exhale slowly for 8s.\n" +
                    "• Keep a notepad beside your bed — write down one worry and tell yourself: *'It is safe on paper; I can face this tomorrow.'*\n\n" +
                    "What thoughts tend to loop most when you try to sleep?";
        }

        // ── 2. PURE GREETINGS & CHECK-INS (only if no emotional/topic substance) ─
        if (isPureGreeting(lowerMessage)) {
            boolean isFirstTurn = context.getHistory() == null || context.getHistory().size() <= 1;
            if (isFirstTurn) {
                return (!studentName.isBlank() ? "Hi " + studentName + "! " : "Hello! ") +
                        "🌿 I'm glad you're here.\n\n" +
                        "How has your day been feeling so far, or what's weighing on your mind right now? You can share anything — big or small.";
            }
            return (!studentName.isBlank() ? "Hey " + studentName + ", " : "Hey there, ") +
                    "I'm right here listening. 🌿 How are you feeling in this moment?";
        }

        // ── 3. META QUESTIONS ABOUT MINDBOT ──────────────────────────────────
        if (isMetaBotQuestion(lowerMessage)) {
            return "I'm MindBot 🌿, your confidential wellness companion on Mindful. I'm here to listen without judgment, help you untangle stress or anxiety, guide calming breathing exercises, and help you reflect before or after tough days.\n\n" +
                    "Whenever you want deeper clinical support, you can also book a licensed counsellor right from the sidebar. How are you holding up today?";
        }

        // ── 4. ACKNOWLEDGEMENT / CLOSING ─────────────────────────────────────
        if (isAcknowledgement(lowerMessage)) {
            if (lowerMessage.equals("yes") || lowerMessage.equals("yeah") || lowerMessage.equals("yep")) {
                return nameComma + "I'm right here with you. Tell me a little more about what's on your mind, or we can walk through a quick grounding exercise together.";
            }
            return (!studentName.isBlank() ? "You're very welcome, " + studentName + ". " : "You're very welcome. ") +
                    "💚 Take one gentle step at a time and be kind to yourself today. I'm always here whenever you need a calm space to talk.";
        }

        // ── 5. EXAM FAILURE / RESULTS / SETBACKS ──────────────────────────────
        if (containsAny(lowerMessage,
                "failed", "fail", "failing", "flunk", "flunked", "backlog", "backlogs",
                "got an f", "didn't pass", "did not pass", "kt ", "arrear", "supply")) {

            String mentionedSubject = findPreviousSubjectInHistory(context);
            // If we already responded to exam failure recently, evolve the response instead of repeating!
            if (botAlreadySaid(context, "worth is never defined by a grade sheet")
                    || botAlreadySaid(context, "setback")
                    || botAlreadySaid(context, "failed an exam")) {
                String subjectPhrase = mentionedSubject != null ? " with **" + mentionedSubject + "**" : "";
                return nameComma + "I can tell how deeply failing that exam" + subjectPhrase + " is sitting on your chest right now. 💚 Repeating it out loud makes sense when your mind keeps circling back to the disappointment.\n\n" +
                        "When a setback like this hits, the hardest part is often the inner critic telling you it's the end of the road — **it isn't**. Thousands of brilliant engineers and graduates have failed a paper and still built careers they're proud of.\n\n" +
                        "Right now, what feels most urgent to you: **calming the anxiety/panic**, **figuring out how to tell your family**, or **talking to a Mindful counsellor** for 1-on-1 support?";
            }

            return greetingPrefix + "I'm really sorry you're going through this. Failing an exam hurts deeply — it's completely natural to feel shocked, stressed, or even ashamed right now. 📚💚\n\n" +
                    "Please remember one grounded truth: **an exam result is a moment in time, never a verdict on your intelligence or your future.** Your worth is never defined by a grade sheet.\n\n" +
                    "If you feel comfortable sharing, which exam or subject was it, and how are you holding up right now?";
        }

        // ── 6. UPCOMING ACADEMIC STRESS / STUDY PRESSURE ─────────────────────
        if (containsAny(lowerMessage,
                "exam", "exams", "study", "studying", "syllabus", "grades", "gpa", "cgpa",
                "attendance", "assignment", "deadline", "submission", "midterm", "finals",
                "math", "mathematics", "calculus", "algebra", "engineering", "physics", "chemistry",
                "homework", "quiz", "test", "college", "university")) {

            if (botAlreadySaid(context, "one single 15-minute task")) {
                return nameComma + "academic pressure can feel relentless when deadlines stack up. 🌿 Instead of forcing yourself to fix everything tonight, let's pause for 30 seconds: unclench your jaw, drop your shoulders, and take one slow exhale.\n\n" +
                        "What feels like the single biggest obstacle right now — is it understanding the material, running out of time, or fear of the outcome?";
            }

            return greetingPrefix + "university workload and exam pressure can become overwhelming so quickly. 📚\n\n" +
                    "Your worth is never defined by grades or productivity. When things pile up, try focusing on just **one single 15-minute task** today, then take a real break.\n\n" +
                    "Which assignment or subject is giving you the most stress right now? Let's break it down together.";
        }

        // ── 7. GENERAL STRESS / OVERWHELM / ANXIETY (with common typos) ──────
        if (containsAny(lowerMessage,
                "stress", "stressed", "stresed", "tension", "tense", "pressure",
                "overwhelmed", "overwhelm", "anxious", "anxiety", "anxity", "panic",
                "can't breathe", "racing heart", "scared", "sacred", "terrified",
                "nervous", "worried", "worry", "freaking out", "panicking")) {

            if (botAlreadySaid(context, "Box Breathing")) {
                return nameComma + "it sounds like that stress is still lingering heavily. 🌿 Let's shift focus for a moment: on a scale from 1 to 10, how intense does it feel right now, and what specific thought or situation is keeping the pressure turned up?";
            }

            boolean startedWithGreeting = startsWithGreeting(lowerMessage);
            String intro = startedWithGreeting
                    ? (!studentName.isBlank() ? "Hi " + studentName + ", I'm glad you reached out. " : "Hi there, I'm glad you reached out. ")
                    : greetingPrefix;

            return intro + "I hear that you're carrying a lot of stress right now, and it's completely okay to feel that way. 🌿\n\n" +
                    "Before we try to solve anything, let's give your nervous system 20 seconds of relief with **Box Breathing**:\n" +
                    "1. Breathe in gently for **4 seconds**\n" +
                    "2. Hold softly for **4 seconds**\n" +
                    "3. Exhale slowly for **4 seconds**\n" +
                    "4. Rest for **4 seconds**\n\n" +
                    "Take one deep breath right now. What has been causing you the most stress today?";
        }

        // ── 8. SADNESS / DEPRESSION / LONELINESS ─────────────────────────────
        if (containsAny(lowerMessage,
                "sad", "depressed", "depresed", "depression", "crying", "cry", "empty",
                "lonely", "alone", "numb", "exhausted", "tired of everything",
                "nobody cares", "hopeless", "hurts", "feeling low", "felling low", "not okay", "not good")) {
            return greetingPrefix + "thank you for being honest with me about how low things feel. Carrying heavy emotions alone is exhausting, and you don't have to pretend to be okay here. 💚\n\n" +
                    "Remember that getting through a heavy day doesn't require giant leaps — drinking a glass of water, opening a window, or talking here for a few minutes counts.\n\n" +
                    "What's been weighing on your heart most recently?";
        }

        // ── 9. BURNOUT / MOTIVATION / FATIGUE ────────────────────────────────
        if (containsAny(lowerMessage,
                "burnout", "burnt out", "no motivation", "unmotivated", "can't focus",
                "procrastinating", "procrastination", "drained", "lazy", "stuck")) {
            return greetingPrefix + "burnout is your mind and body's signal that your emotional battery is depleted. 🔋\n\n" +
                    "Pushing harder when you're empty only creates more friction. Give yourself permission to take one guilt-free break today.\n\n" +
                    "What is one small, low-pressure thing that usually helps you recharge even slightly?";
        }

        // ── 10. RELATIONSHIPS / FAMILY CONFLICTS ─────────────────────────────
        if (containsAny(lowerMessage,
                "boyfriend", "girlfriend", "partner", "parents", "mom", "dad", "mother", "father",
                "family", "breakup", "relationship", "fight", "argument", "intimacy", "friend", "friends")) {
            return greetingPrefix + "relationships and family expectations carry so much emotional weight. It takes real courage to talk about it. 🌿\n\n" +
                    "It's completely understandable to feel hurt, misunderstood, or conflicted when relationships hit tension.\n\n" +
                    "What happened recently that's been staying on your mind?";
        }

        // ── 11. SLEEP ISSUES / INSOMNIA ──────────────────────────────────────
        if (containsAny(lowerMessage, "sleep", "insomnia", "awake", "nightmare", "can't sleep", "cant sleep", "tired", "sleepy")) {
            return greetingPrefix + "lack of sleep makes every single worry feel twice as loud. 🌙\n\n" +
                    "Try dimming your screen, relaxing your shoulders, and taking five slow breaths with longer exhales than inhales.\n\n" +
                    "Have you been having trouble falling asleep, or is your mind running through worries at night?";
        }

        // ── 12. NON-WELLNESS USE CASES ───────────────────────────────────────
        if (containsAny(lowerMessage, "write code", "solve math", "write an essay", "python code", "java code", "build a website")) {
            return "I'm here specifically to support your mental wellbeing, emotional health, and personal growth. Let's focus on how you're feeling and how your day is going.";
        }

        // ── 13. DIVERSE, NON-REPETITIVE EMPATHETIC DEFAULTS ──────────────────
        List<String> dynamicResponses = getEmpatheticDefaults(studentName);
        for (String candidate : dynamicResponses) {
            if (!botAlreadySaid(context, candidate.substring(0, Math.min(35, candidate.length())))) {
                return candidate;
            }
        }
        int index = Math.abs((lowerMessage.hashCode() + (context.getHistory() != null ? context.getHistory().size() : 0)) % dynamicResponses.size());
        return dynamicResponses.get(index);
    }

    private List<String> getEmpatheticDefaults(String studentName) {
        String nameRef = !studentName.isBlank() ? studentName + ", " : "";
        String hiName = !studentName.isBlank() ? studentName : "friend";
        return Arrays.asList(
                "I'm right here with you, " + hiName + ". 🌿 Whatever you're carrying right now is valid, and you don't have to rush through it. Could you share a little more about what's been happening?",
                "I hear you, " + nameRef + "and I appreciate you opening up here. 💚 What part of this situation feels hardest for you right now?",
                "Thank you for trusting this space, " + nameRef + "sometimes putting thoughts into words is the hardest first step. How has this been affecting your energy or mood today?",
                "I'm listening carefully, " + nameRef + "without any judgment. 🍃 Take a slow breath — what kind of support would feel most helpful right now: just venting, calming down, or thinking through next steps?"
        );
    }

    private boolean isPureGreeting(String text) {
        return text != null && !text.isBlank() && PURE_GREETING_PATTERN.matcher(text.trim()).matches();
    }

    private boolean startsWithGreeting(String text) {
        if (text == null) return false;
        return text.startsWith("hi ") || text.startsWith("hii") || text.startsWith("hello")
                || text.startsWith("hey") || text.startsWith("good morning")
                || text.startsWith("good afternoon") || text.startsWith("good evening");
    }

    private boolean isAcknowledgement(String text) {
        return text != null && !text.isBlank() && ACK_PATTERN.matcher(text.trim()).matches();
    }

    private boolean isMetaBotQuestion(String text) {
        return containsAny(text, "who are you", "what are you", "what can you do", "are you real", "are you an ai");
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

    private boolean botAlreadySaid(ConversationContext context, String snippet) {
        if (context == null || context.getHistory() == null) return false;
        String lowerSnippet = snippet.toLowerCase();
        for (LlmMessage msg : context.getHistory()) {
            if (("assistant".equalsIgnoreCase(msg.getRole()) || "bot".equalsIgnoreCase(msg.getRole()))
                    && msg.getContent() != null
                    && msg.getContent().toLowerCase().contains(lowerSnippet)) {
                return true;
            }
        }
        return false;
    }

    private boolean historyMentionsAny(ConversationContext context, String... words) {
        if (context == null || context.getHistory() == null) return false;
        for (LlmMessage msg : context.getHistory()) {
            if (msg.getContent() != null && containsAny(msg.getContent().toLowerCase(), words)) {
                return true;
            }
        }
        return false;
    }

    private String findPreviousSubjectInHistory(ConversationContext context) {
        if (context == null || context.getHistory() == null) return null;
        List<LlmMessage> h = context.getHistory();
        for (int i = h.size() - 1; i >= 1; i--) {
            LlmMessage userMsg = h.get(i);
            LlmMessage prevBot = h.get(i - 1);
            if ("user".equalsIgnoreCase(userMsg.getRole())
                    && ("assistant".equalsIgnoreCase(prevBot.getRole()) || "bot".equalsIgnoreCase(prevBot.getRole()))
                    && prevBot.getContent() != null
                    && prevBot.getContent().toLowerCase().contains("which exam or subject")
                    && userMsg.getContent() != null
                    && userMsg.getContent().length() <= 80) {
                return cleanSubjectName(userMsg.getContent());
            }
        }
        return null;
    }

    private String cleanSubjectName(String input) {
        if (input == null || input.isBlank()) return "your subject";
        String trimmed = input.trim();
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
        } else if (containsAny(lower, "overwhelmed", "stressed", "stresed", "stress", "too much", "can't cope", "drowning", "buried", "swamped")) {
            mood = "OVERWHELMED";
            sentiment = -0.55;
            intensity = 0.8;
            emotions.add("overwhelmed");
            emotions.add("stress");
        } else if (containsAny(lower, "anxious", "anxity", "worry", "worried", "nervous", "scared", "fear", "panic", "tense", "uneasy", "sacred")) {
            mood = "ANXIOUS";
            sentiment = -0.5;
            intensity = 0.75;
            emotions.add("anxiety");
            emotions.add("worry");
        } else if (containsAny(lower, "sad", "crying", "depress", "hurt", "grief", "down", "low", "unhappy", "miserable", "failed", "failing")) {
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
        return true;
    }

    @Override
    public String getProviderName() {
        return "ClinicalRuleBasedFallback";
    }
}
