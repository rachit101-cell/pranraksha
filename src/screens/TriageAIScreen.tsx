// src/screens/TriageAIScreen.tsx — fully debugged
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  Animated, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';

import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { TriageAIService } from '../services/TriageAIService';
import { TriageMessage, MISTReport, RootStackParamList } from '../types';

type Nav   = NativeStackNavigationProp<RootStackParamList, 'TriageAI'>;
type Route = RouteProp<RootStackParamList, 'TriageAI'>;

const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'hi', label: 'हि', name: 'Hindi'   },
  { code: 'ta', label: 'த',  name: 'Tamil'   },
  { code: 'te', label: 'తె', name: 'Telugu'  },
  { code: 'kn', label: 'ಕ',  name: 'Kannada' },
  { code: 'mr', label: 'म',  name: 'Marathi' },
];

export default function TriageAIScreen() {
  const navigation = useNavigation<Nav>();
  const route      = useRoute<Route>();
  const store      = useAppStore();
  const crash      = store.currentIncident?.crash;

  const [messages,     setMessages]     = useState<TriageMessage[]>([]);
  const [input,        setInput]        = useState('');
  const [isThinking,   setIsThinking]   = useState(false);
  const [language,     setLanguage]     = useState('en');
  const [isEscalated,  setIsEscalated]  = useState(false);
  const [mist,         setMist]         = useState<MISTReport | null>(null);
  const [isSpeaking,   setIsSpeaking]   = useState(false);
  const [showMist,     setShowMist]     = useState(false);
  const [initialized,  setInitialized]  = useState(false);

  const scrollRef   = useRef<ScrollView>(null);
  const inputRef    = useRef<TextInput>(null);
  const pulseAnim   = useRef(new Animated.Value(1)).current;
  const langRef     = useRef('en'); // track language without stale closure

  // ─── Pulse for escalation banner ───────────────────────────
  useEffect(() => {
    if (!isEscalated) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.03, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.00, duration: 500, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [isEscalated]);

  // ─── Initial session start ──────────────────────────────────
  useEffect(() => {
    if (!crash || initialized) return;
    setInitialized(true);
    TriageAIService.reset();
    startOpeningMessage('en');
  }, [crash]);

  // ─── Start opening message in given language ────────────────
  const startOpeningMessage = async (lang: string) => {
    if (!crash) return;
    setIsThinking(true);
    setMessages([]);
    store.clearTriageMessages();
    try {
      const opening = await TriageAIService.openingMessage(crash, lang);
      const msg     = TriageAIService.buildTriageMessage('ai', opening);
      setMessages([msg]);
      store.addTriageMessage(msg);
      speakText(opening, lang);
    } catch (e) {
      // Fallback opening if API fails
      const fallback = lang === 'hi'
        ? 'मैं आपकी बात सुन सकता हूँ। मदद 6 मिनट में आ रही है। क्या आप ठीक हैं?'
        : 'I can hear you. Help is on the way in 6 minutes. Are you conscious and breathing?';
      const msg = TriageAIService.buildTriageMessage('ai', fallback);
      setMessages([msg]);
    }
    setIsThinking(false);
  };

  // ─── Language change — BUG FIX: call API directly ──────────
  const changeLanguage = async (code: string) => {
    if (code === langRef.current || isThinking) return;
    langRef.current = code;
    setLanguage(code);
    TriageAIService.reset();
    setMist(null);
    setIsEscalated(false);
    setShowMist(false);
    startOpeningMessage(code); // directly call — don't rely on useEffect
  };

  // ─── Send message ───────────────────────────────────────────
  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !crash || isThinking) return;
    setInput('');

    const userMsg = TriageAIService.buildTriageMessage('user', trimmed);
    setMessages((prev) => [...prev, userMsg]);
    store.addTriageMessage(userMsg);
    setIsThinking(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const result = await TriageAIService.sendMessage(trimmed, crash, langRef.current);

      const aiMsg = TriageAIService.buildTriageMessage('ai', result.reply);
      setMessages((prev) => [...prev, aiMsg]);
      store.addTriageMessage(aiMsg);

      // Escalation
      if (result.escalate && !isEscalated) {
        setIsEscalated(true);
        store.updateIncidentStatus('confirmed');
      }

      // MIST report — BUG FIX: set state properly
      if (result.mist) {
        setMist(result.mist);
        store.setTriageMist(result.mist);
        setShowMist(true); // auto-open MIST panel when generated
      }

      speakText(result.reply, langRef.current);
    } catch (e) {
      const errMsg = TriageAIService.buildTriageMessage('ai', 'Stay calm. Help is coming. Can you tell me where it hurts?');
      setMessages((prev) => [...prev, errMsg]);
    }

    setIsThinking(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
  }, [crash, isThinking, isEscalated]);

  // ─── Request MIST manually ──────────────────────────────────
  const requestMist = async () => {
    if (mist) {
      setShowMist(!showMist);
      return;
    }
    setShowMist(true);
    // Don't call sendMessage for MIST — request it as a separate API call
    if (!crash) return;
    setIsThinking(true);
    try {
      const result = await TriageAIService.sendMessage(
        'Generate MIST report now.',
        crash,
        langRef.current,
      );
      if (result.mist) {
        setMist(result.mist);
        store.setTriageMist(result.mist);
      } else {
        // API worked but no MIST in response — add message to chat
        const aiMsg = TriageAIService.buildTriageMessage('ai', result.reply);
        setMessages((prev) => [...prev, aiMsg]);
      }
    } catch {
      setShowMist(false); // close panel on error
    }
    setIsThinking(false);
  };

  // ─── TTS ────────────────────────────────────────────────────
  const speakText = (text: string, lang: string) => {
    const voices: Record<string, string> = {
      en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN',
      te: 'te-IN', kn: 'kn-IN', mr: 'mr-IN',
    };
    try {
      Speech.speak(text.substring(0, 200), {  // limit length for TTS
        language: voices[lang] ?? 'en-IN',
        rate:     0.9,
        onStart:  () => setIsSpeaking(true),
        onDone:   () => setIsSpeaking(false),
        onError:  () => setIsSpeaking(false),
      });
    } catch {}
  };

  const stopSpeaking = () => {
    try { Speech.stop(); } catch {}
    setIsSpeaking(false);
  };

  const currentLangName = LANGUAGES.find((l) => l.code === language)?.name ?? 'English';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >

        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() =>
              navigation.navigate('AmbulanceTracking', {
                incidentId: route.params.incidentId,
              })
            }
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>

          <View style={styles.headerCenter}>
            <View style={[
              styles.aiDot,
              { backgroundColor: isThinking ? COLORS.warning : COLORS.primary },
            ]} />
            <Text style={styles.headerTitle}>Triage AI</Text>
            <Text style={styles.headerLang}>· {currentLangName}</Text>
            {isSpeaking && (
              <TouchableOpacity onPress={stopSpeaking} style={styles.speakerBtn}>
                <Ionicons name="volume-high" size={15} color={COLORS.ai} />
              </TouchableOpacity>
            )}
          </View>

          {/* Document icon — BUG FIX: never disabled, shows status */}
          <TouchableOpacity style={styles.mistBtn} onPress={requestMist}>
            <Ionicons
              name="document-text-outline"
              size={20}
              color={mist ? COLORS.primary : COLORS.textTertiary}
            />
            {mist && <View style={styles.mistDot} />}
          </TouchableOpacity>
        </View>

        {/* ── Escalation banner ── */}
        {isEscalated && (
          <Animated.View
            style={[styles.escalationBanner, { transform: [{ scale: pulseAnim }] }]}
          >
            <Ionicons name="warning" size={15} color={COLORS.emergencyDark} />
            <Text style={styles.escalationText}>
              Severity escalated — ambulance crew alerted
            </Text>
          </Animated.View>
        )}

        {/* Family notification reminder */}
        <TouchableOpacity
          style={styles.familyReminder}
          onPress={() =>
            navigation.navigate('AmbulanceTracking', {
              incidentId: route.params.incidentId,
            })
          }
        >
          <View style={styles.familyReminderLeft}>
            <Ionicons name="people" size={15} color={COLORS.warningDark} />
            <Text style={styles.familyReminderText}>
              Notify family via WhatsApp / SMS / Call
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color={COLORS.warningDark} />
        </TouchableOpacity>

        {/* ── Language selector ── */}
        <View style={styles.langBar}>
          <Text style={styles.langHint}>Language:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.langScroll}
          >
            {LANGUAGES.map((l) => (
              <TouchableOpacity
                key={l.code}
                style={[
                  styles.langBtn,
                  language === l.code && styles.langBtnActive,
                ]}
                onPress={() => changeLanguage(l.code)}
                disabled={isThinking}
              >
                <Text style={[
                  styles.langBtnText,
                  language === l.code && styles.langBtnTextActive,
                ]}>
                  {l.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── MIST Report panel — BUG FIX: always renders when showMist ── */}
        {showMist && (
          <View style={styles.mistPanel}>
            <View style={styles.mistPanelHeader}>
              <Ionicons name="document-text" size={15} color={COLORS.primaryDark} />
              <Text style={styles.mistTitle}>MIST Report — sent to hospital</Text>
              <TouchableOpacity onPress={() => setShowMist(false)}>
                <Ionicons name="close" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            {mist ? (
              <>
                <MISTRow label="Mechanism" value={mist.mechanism || '—'} />
                <MISTRow label="Injuries"  value={
                  Array.isArray(mist.injuriesSuspected) && mist.injuriesSuspected.length > 0
                    ? mist.injuriesSuspected.join(', ')
                    : '—'
                } />
                <MISTRow label="HR / SpO2" value={
                  `${mist.signs?.hr ?? '—'} bpm / ${mist.signs?.spo2 ?? '—'}%`
                } />
                <MISTRow label="Conscious" value={mist.signs?.consciousness ?? '—'} />
                <MISTRow label="Treatment" value={mist.treatmentGiven || 'None yet'} />
                <MISTRow label="Severity"  value={`${mist.severity ?? '—'} / 5`} />
              </>
            ) : isThinking ? (
              <View style={styles.mistWaiting}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.mistWaitingText}>Generating MIST report...</Text>
              </View>
            ) : (
              <View style={styles.mistWaiting}>
                <Ionicons name="information-circle-outline" size={16} color={COLORS.primaryMid} />
                <Text style={styles.mistWaitingText}>
                  Have a short conversation first, then tap the icon again to generate the report.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ── Chat area ── */}
        <ScrollView
          ref={scrollRef}
          style={styles.chatArea}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            scrollRef.current?.scrollToEnd({ animated: true })
          }
        >
          {/* Crash context card */}
          {crash && (
            <View style={styles.contextCard}>
              <Ionicons name="information-circle" size={15} color={COLORS.infoDark} />
              <Text style={styles.contextText}>
                {crash.address} · Severity {crash.severityScore.toFixed(1)}/5 ·
                Ambulance dispatched
              </Text>
            </View>
          )}

          {/* Messages */}
          {messages.map((msg) => (
            <ChatBubble key={msg.id} message={msg} />
          ))}

          {/* Thinking indicator */}
          {isThinking && (
            <View style={styles.thinkingRow}>
              <View style={styles.thinkingBubble}>
                <ActivityIndicator size="small" color={COLORS.ai} />
                <Text style={styles.thinkingText}>AI thinking...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* ── Quick replies ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.quickScroll}
          contentContainerStyle={styles.quickContent}
        >
          {[
            'Chest pain',
            "Can't breathe",
            'Bleeding',
            'Head hurts',
            'I\'m okay',
            'Unconscious person',
          ].map((r) => (
            <TouchableOpacity
              key={r}
              style={styles.quickReply}
              onPress={() => sendMessage(r)}
              disabled={isThinking}
            >
              <Text style={styles.quickReplyText}>{r}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Input bar ── */}
        <View style={styles.inputBar}>
          <TextInput
            ref={inputRef}
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder={`Type in ${currentLangName}...`}
            placeholderTextColor={COLORS.textTertiary}
            returnKeyType="send"
            onSubmitEditing={() => sendMessage(input)}
            multiline={false}
            editable={!isThinking}
          />
          <TouchableOpacity
            style={[styles.sendBtn, { opacity: input.trim() && !isThinking ? 1 : 0.4 }]}
            onPress={() => sendMessage(input)}
            disabled={!input.trim() || isThinking}
          >
            <Ionicons name="send" size={17} color={COLORS.white} />
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Chat Bubble ─────────────────────────────────────────────
function ChatBubble({ message }: { message: TriageMessage }) {
  const isAI = message.role === 'ai';
  return (
    <View style={[styles.bubbleRow, isAI ? styles.bubbleLeft : styles.bubbleRight]}>
      {isAI && (
        <View style={styles.avatarWrap}>
          <Ionicons name="medical" size={13} color={COLORS.white} />
        </View>
      )}
      <View style={[styles.bubble, isAI ? styles.bubbleAI : styles.bubbleUser]}>
        <Text style={[
          styles.bubbleText,
          isAI ? styles.bubbleTextAI : styles.bubbleTextUser,
        ]}>
          {message.content}
        </Text>
        <Text style={[
          styles.bubbleTime,
          { color: isAI ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)' },
        ]}>
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit', minute: '2-digit',
          })}
        </Text>
      </View>
    </View>
  );
}

// ─── MIST row ────────────────────────────────────────────────
function MISTRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.mistRow}>
      <Text style={styles.mistLabel}>{label}</Text>
      <Text style={styles.mistValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },

  header:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  backBtn:      { width: 36, height: 36, borderRadius: RADIUS.md, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center' },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  aiDot:        { width: 8, height: 8, borderRadius: 4 },
  headerTitle:  { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  headerLang:   { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },
  speakerBtn:   { padding: 4, marginLeft: 2 },
  mistBtn:      { width: 36, height: 36, borderRadius: RADIUS.md, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  mistDot:      { position: 'absolute', top: 6, right: 6, width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.primary },

  escalationBanner: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.emergencyLight, paddingHorizontal: SPACING.base, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.emergencyMid },
  escalationText:   { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.semibold, color: COLORS.emergencyDark },

  familyReminder:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.base, paddingVertical: 10, backgroundColor: COLORS.warningLight, borderBottomWidth: 1, borderBottomColor: COLORS.warning + '50' },
  familyReminderLeft:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  familyReminderText:  { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.medium, color: COLORS.warningDark },

  langBar:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  langHint:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginRight: SPACING.sm, flexShrink: 0 },
  langScroll: { flexDirection: 'row', gap: SPACING.sm },
  langBtn:        { paddingHorizontal: SPACING.md, paddingVertical: 5, borderRadius: RADIUS.full, backgroundColor: COLORS.surfaceAlt, borderWidth: 1, borderColor: COLORS.border },
  langBtnActive:  { backgroundColor: COLORS.aiLight, borderColor: COLORS.ai },
  langBtnText:    { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, fontWeight: TYPOGRAPHY.medium },
  langBtnTextActive:{ color: COLORS.aiDark, fontWeight: TYPOGRAPHY.bold },

  mistPanel:       { backgroundColor: COLORS.primaryLight, borderBottomWidth: 1, borderBottomColor: COLORS.primaryMid, paddingHorizontal: SPACING.base, paddingVertical: SPACING.md },
  mistPanelHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  mistTitle:       { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark, flex: 1 },
  mistRow:         { flexDirection: 'row', gap: SPACING.sm, marginBottom: 5, alignItems: 'flex-start' },
  mistLabel:       { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.primaryDark, width: 76, flexShrink: 0 },
  mistValue:       { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDeep, flex: 1, lineHeight: 16 },
  mistWaiting:     { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: 4 },
  mistWaitingText: { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, flex: 1 },

  chatArea:    { flex: 1, backgroundColor: COLORS.surface },
  chatContent: { padding: SPACING.base, gap: SPACING.sm, paddingBottom: SPACING.lg },

  contextCard: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, backgroundColor: COLORS.infoLight, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.infoDark + '30' },
  contextText: { fontSize: TYPOGRAPHY.sm, color: COLORS.infoDark, flex: 1, lineHeight: 18 },

  bubbleRow:   { flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm },
  bubbleLeft:  { justifyContent: 'flex-start' },
  bubbleRight: { flexDirection: 'row-reverse', justifyContent: 'flex-start' },
  avatarWrap:  { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.ai, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  bubble:      { maxWidth: '78%', borderRadius: RADIUS.lg, padding: SPACING.md },
  bubbleAI:    { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: RADIUS.sm, ...SHADOWS.sm },
  bubbleUser:  { backgroundColor: COLORS.primary, borderBottomRightRadius: RADIUS.sm },
  bubbleText:  { fontSize: TYPOGRAPHY.base, lineHeight: 22 },
  bubbleTextAI:  { color: COLORS.text },
  bubbleTextUser:{ color: COLORS.white },
  bubbleTime:  { fontSize: TYPOGRAPHY.xs, marginTop: 4 },

  thinkingRow:    { flexDirection: 'row', justifyContent: 'flex-start' },
  thinkingBubble: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  thinkingText:   { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },

  quickScroll:  { flexGrow: 0, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.white },
  quickContent: { paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm, gap: SPACING.sm, flexDirection: 'row' },
  quickReply:   { paddingHorizontal: SPACING.md, paddingVertical: 7, borderRadius: RADIUS.full, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  quickReplyText:{ fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },

  inputBar:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm, gap: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.white },
  textInput: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.xl, paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, fontSize: TYPOGRAPHY.base, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border },
  sendBtn:   { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', ...SHADOWS.sm },
});