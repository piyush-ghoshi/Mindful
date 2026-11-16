package com.mindful.wellness.ai.provider;

import com.mindful.wellness.ai.model.ConversationContext;
import com.mindful.wellness.dto.MoodAnalysisResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Provider Manager coordinating AI execution, provider selection, and graceful failover.
 *
 * Implements resilient multi-tier execution:
 * 1. Tier 1: Groq AI Provider (high-speed Llama-3.1 inference)
 * 2. Tier 2: Google Gemini AI Provider (Gemini 1.5 Flash / 2.0 Flash)
 * 3. Tier 3: Intelligent, context-aware rule-based clinical fallback provider
 */
@Slf4j
@Service
public class AiProviderManager {

    private final AiProvider groqProvider;
    private final AiProvider geminiProvider;
    private final AiProvider fallbackProvider;

    public AiProviderManager(
            @Qualifier("groqAiProvider") AiProvider groqProvider,
            @Qualifier("geminiAiProvider") AiProvider geminiProvider,
            @Qualifier("fallbackCompanionProvider") AiProvider fallbackProvider) {
        this.groqProvider = groqProvider;
        this.geminiProvider = geminiProvider;
        this.fallbackProvider = fallbackProvider;
    }

    /**
     * Generate companion response with automatic multi-tier failover.
     */
    public String generateCompanionReply(ConversationContext context) {
        // Tier 1: Groq
        if (groqProvider.isAvailable()) {
            try {
                String reply = groqProvider.generateCompanionReply(context);
                if (reply != null && !reply.isBlank()) {
                    log.debug("Companion reply generated via {}", groqProvider.getProviderName());
                    return reply;
                }
                log.warn("{} returned empty response. Failing over...", groqProvider.getProviderName());
            } catch (Exception e) {
                log.error("{} error: {}. Failing over...", groqProvider.getProviderName(), e.getMessage());
            }
        }

        // Tier 2: Gemini
        if (geminiProvider.isAvailable()) {
            try {
                String reply = geminiProvider.generateCompanionReply(context);
                if (reply != null && !reply.isBlank()) {
                    log.debug("Companion reply generated via {}", geminiProvider.getProviderName());
                    return reply;
                }
                log.warn("{} returned empty response. Failing over...", geminiProvider.getProviderName());
            } catch (Exception e) {
                log.error("{} error: {}. Failing over...", geminiProvider.getProviderName(), e.getMessage());
            }
        }

        // Tier 3: Intelligent Clinical Fallback
        log.info("Using intelligent fallback provider: {}", fallbackProvider.getProviderName());
        return fallbackProvider.generateCompanionReply(context);
    }

    /**
     * Analyze mood with automatic multi-tier failover.
     */
    public MoodAnalysisResult analyzeMood(String messageContent, List<String> conversationContext) {
        if (groqProvider.isAvailable()) {
            try {
                MoodAnalysisResult result = groqProvider.analyzeMood(messageContent, conversationContext);
                if (result != null && result.getMood() != null) {
                    return result;
                }
            } catch (Exception e) {
                log.warn("{} mood analysis failed: {}. Trying next provider", groqProvider.getProviderName(), e.getMessage());
            }
        }

        if (geminiProvider.isAvailable()) {
            try {
                MoodAnalysisResult result = geminiProvider.analyzeMood(messageContent, conversationContext);
                if (result != null && result.getMood() != null) {
                    return result;
                }
            } catch (Exception e) {
                log.warn("{} mood analysis failed: {}. Trying fallback", geminiProvider.getProviderName(), e.getMessage());
            }
        }

        return fallbackProvider.analyzeMood(messageContent, conversationContext);
    }

    /**
     * Generate clinical report JSON with automatic multi-tier failover.
     */
    public String generateReportJson(String userName, String conversationSummary, String detectedSeverity) {
        if (groqProvider.isAvailable()) {
            try {
                String json = groqProvider.generateReportJson(userName, conversationSummary, detectedSeverity);
                if (json != null && !json.isBlank() && json.contains("{")) {
                    return json;
                }
            } catch (Exception e) {
                log.warn("{} report generation failed: {}. Trying next provider", groqProvider.getProviderName(), e.getMessage());
            }
        }

        if (geminiProvider.isAvailable()) {
            try {
                String json = geminiProvider.generateReportJson(userName, conversationSummary, detectedSeverity);
                if (json != null && !json.isBlank() && json.contains("{")) {
                    return json;
                }
            } catch (Exception e) {
                log.warn("{} report generation failed: {}. Trying fallback", geminiProvider.getProviderName(), e.getMessage());
            }
        }

        return fallbackProvider.generateReportJson(userName, conversationSummary, detectedSeverity);
    }

    public String getActivePrimaryProviderName() {
        if (groqProvider.isAvailable()) return groqProvider.getProviderName();
        if (geminiProvider.isAvailable()) return geminiProvider.getProviderName();
        return "Intelligent Conversational Engine (Offline/Fallback)";
    }
}
