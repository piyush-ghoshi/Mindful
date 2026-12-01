package com.mindful.wellness.ai.memory;

import com.mindful.wellness.ai.model.ConversationContext;
import com.mindful.wellness.ai.model.LlmMessage;
import com.mindful.wellness.entity.ChatMessage;
import com.mindful.wellness.entity.ChatSession;
import com.mindful.wellness.entity.User;
import com.mindful.wellness.repository.ChatMessageRepository;
import com.mindful.wellness.repository.ChatSessionRepository;
import com.mindful.wellness.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Service managing conversation memory, windowed dialogue history,
 * and contextual grounding for AI sessions.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ConversationMemoryService {

    private final ChatMessageRepository messageRepository;
    private final ChatSessionRepository sessionRepository;
    private final UserRepository userRepository;

    private static final int MAX_MEMORY_TURNS = 10;

    /**
     * Assemble full ConversationContext for an ongoing session and new user input.
     */
    @Transactional(readOnly = true)
    public ConversationContext buildContext(UUID userId, UUID sessionId, String latestUserMessage) {
        User user = userRepository.findById(userId).orElse(null);
        String userName = (user != null && user.getFirstName() != null) ? user.getFirstName() : "Student";
        String language = (user != null && user.getLanguagePreference() != null) ? user.getLanguagePreference() : "en";

        ChatSession session = sessionRepository.findById(sessionId).orElse(null);
        String sessionType = (session != null && session.getSessionType() != null) ? session.getSessionType() : "CASUAL";
        String detectedSeverity = (session != null && session.getDetectedSeverity() != null) ? session.getDetectedSeverity() : "NORMAL";
        Integer highestRisk = (session != null) ? session.getHighestRiskScore() : 0;

        List<ChatMessage> dbMessages = messageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);

        // ChatService saves the latest user message before calling generateBotReply().
        // Drop that trailing message from `history` so LLM providers don't receive it twice.
        int effectiveEnd = dbMessages.size();
        if (effectiveEnd > 0 && latestUserMessage != null) {
            ChatMessage tail = dbMessages.get(effectiveEnd - 1);
            if ("USER".equalsIgnoreCase(tail.getRole())
                    && latestUserMessage.equals(tail.getContent())) {
                effectiveEnd--;
            }
        }

        // Resolve latest detected mood across recent user messages
        String currentMood = null;
        for (int i = dbMessages.size() - 1; i >= 0; i--) {
            ChatMessage m = dbMessages.get(i);
            if ("USER".equalsIgnoreCase(m.getRole()) && m.getMoodDetected() != null && !m.getMoodDetected().isBlank()) {
                currentMood = m.getMoodDetected();
                break;
            }
        }

        List<LlmMessage> history = new ArrayList<>();
        int startIndex = Math.max(0, effectiveEnd - MAX_MEMORY_TURNS);
        for (int i = startIndex; i < effectiveEnd; i++) {
            ChatMessage dbMsg = dbMessages.get(i);
            String role = "BOT".equalsIgnoreCase(dbMsg.getRole()) ? "assistant" : "user";
            history.add(LlmMessage.builder()
                    .role(role)
                    .content(dbMsg.getContent())
                    .timestamp(dbMsg.getCreatedAt())
                    .build());
        }

        return ConversationContext.builder()
                .userId(userId)
                .userName(userName)
                .sessionId(sessionId)
                .sessionType(sessionType)
                .languagePreference(language)
                .history(history)
                .latestUserMessage(latestUserMessage)
                .currentMood(currentMood)
                .detectedSeverity(detectedSeverity)
                .highestRiskScore(highestRisk)
                .build();
    }

    /**
     * Extract recent dialogue as raw text list (useful for sentiment context).
     */
    @Transactional(readOnly = true)
    public List<String> getRecentContextSnippets(UUID sessionId, int count) {
        List<ChatMessage> messages = messageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);
        List<String> snippets = new ArrayList<>();
        int start = Math.max(0, messages.size() - count);
        for (int i = start; i < messages.size(); i++) {
            ChatMessage m = messages.get(i);
            snippets.add(m.getRole() + ": " + m.getContent());
        }
        return snippets;
    }
}
