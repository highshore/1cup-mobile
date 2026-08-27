import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import { Redirect, router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { formatCountdown } from "@/lib/format";
import { messageFromError } from "@/lib/errors";
import { useAuth } from "@/providers/AuthProvider";
import { colors, radius, spacing, type } from "@/theme/tokens";

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_INTERVAL_MS = 30 * 1000;
const PENDING_KEY = "onecup.pending-phone-otp";

interface PendingOtp {
  phone: string;
  sentAt: number;
}

function digits(value: string) {
  return value.replace(/\D/g, "").slice(0, 11);
}

function validPhone(value: string) {
  const normalized = digits(value);
  return normalized.startsWith("01") && normalized.length >= 10;
}

async function readPending(): Promise<PendingOtp | null> {
  const raw = await SecureStore.getItemAsync(PENDING_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PendingOtp>;
    if (typeof parsed.phone !== "string" || typeof parsed.sentAt !== "number") return null;
    if (Date.now() - parsed.sentAt >= OTP_TTL_MS) return null;
    return { phone: parsed.phone, sentAt: parsed.sentAt };
  } catch {
    return null;
  }
}

export default function LoginScreen() {
  const { user, loading: authLoading, sendOtp, verifyOtp } = useAuth();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const submittedCode = useRef<string | null>(null);
  const codeInput = useRef<TextInput>(null);

  useEffect(() => {
    void readPending().then((pending) => {
      if (!pending) return;
      setPhone(pending.phone);
      setSentAt(pending.sentAt);
      setNotice("카카오 알림톡으로 받은 인증번호를 입력해주세요.");
      setTimeout(() => codeInput.current?.focus(), 80);
    });
  }, []);

  useEffect(() => {
    if (sentAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [sentAt]);

  const elapsed = sentAt === null ? 0 : now - sentAt;
  const validFor = sentAt === null ? 0 : Math.max(0, Math.ceil((OTP_TTL_MS - elapsed) / 1000));
  const resendIn = sentAt === null ? 0 : Math.max(0, Math.ceil((RESEND_INTERVAL_MS - elapsed) / 1000));
  const codeSent = sentAt !== null && validFor > 0;

  useEffect(() => {
    if (sentAt === null || validFor > 0) return;
    void SecureStore.deleteItemAsync(PENDING_KEY);
    setSentAt(null);
    setCode("");
    setNotice(null);
    setError("인증번호 유효시간이 지났습니다. 다시 요청해주세요.");
  }, [sentAt, validFor]);

  const requestCode = useCallback(async (resend = false) => {
    if (!validPhone(phone)) return;
    setBusy("send");
    setError(null);
    setNotice(null);
    try {
      await sendOtp(digits(phone));
      const timestamp = Date.now();
      const pending: PendingOtp = { phone: digits(phone), sentAt: timestamp };
      await SecureStore.setItemAsync(PENDING_KEY, JSON.stringify(pending));
      setPhone(pending.phone);
      setSentAt(timestamp);
      setNow(timestamp);
      setCode("");
      submittedCode.current = null;
      setNotice(resend ? "인증번호를 다시 보냈어요." : "카카오 알림톡(또는 문자)을 확인해주세요.");
      setTimeout(() => codeInput.current?.focus(), 80);
    } catch (cause) {
      setError(messageFromError(cause, "인증번호 전송에 실패했습니다."));
    } finally {
      setBusy(null);
    }
  }, [phone, sendOtp]);

  const submitCode = useCallback(async () => {
    if (!codeSent || code.length !== 6) return;
    submittedCode.current = code;
    setBusy("verify");
    setError(null);
    try {
      await verifyOtp(digits(phone), code);
      await SecureStore.deleteItemAsync(PENDING_KEY);
      setNotice("로그인했어요. 이동 중입니다…");
      router.replace("/(app)/(tabs)/home");
    } catch (cause) {
      setError(messageFromError(cause, "인증번호를 확인하지 못했습니다."));
      submittedCode.current = null;
      codeInput.current?.focus();
    } finally {
      setBusy(null);
    }
  }, [code, codeSent, phone, verifyOtp]);

  useEffect(() => {
    if (code.length === 6 && !busy && submittedCode.current !== code) void submitCode();
  }, [busy, code, submitCode]);

  const canSubmit = useMemo(
    () => codeSent ? code.length === 6 : validPhone(phone),
    [code.length, codeSent, phone]
  );

  if (!authLoading && user) return <Redirect href="/(app)/(tabs)/home" />;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandMark}><Text style={styles.brandText}>1</Text></View>
          <Text style={styles.eyebrow}>BUSINESS ENGLISH COMMUNITY</Text>
          <Text style={styles.title}>영어 한잔,{"\n"}이제 어디서든.</Text>
          <Text style={styles.subtitle}>기존 웹 계정과 같은 전화번호로 시작하세요.</Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>휴대폰으로 로그인</Text>
            <Text style={styles.label}>휴대폰 번호</Text>
            <View style={styles.inputRow}>
              <TextInput
                value={phone}
                onChangeText={(value) => setPhone(digits(value))}
                editable={!codeSent && !busy}
                placeholder="01012345678"
                placeholderTextColor="#aaa69d"
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                style={[styles.input, codeSent && styles.inputLocked]}
                accessibilityLabel="휴대폰 번호"
              />
              {codeSent ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void SecureStore.deleteItemAsync(PENDING_KEY);
                    setSentAt(null);
                    setCode("");
                    setError(null);
                    setNotice(null);
                  }}
                  hitSlop={10}
                >
                  <Text style={styles.edit}>변경</Text>
                </Pressable>
              ) : null}
            </View>
            {!codeSent && phone.length > 0 && !validPhone(phone) ? <Text style={styles.validation}>올바른 휴대폰 번호를 입력해주세요.</Text> : null}

            {codeSent ? (
              <>
                <Text style={[styles.label, styles.codeLabel]}>인증번호 6자리</Text>
                <TextInput
                  ref={codeInput}
                  value={code}
                  onChangeText={(value) => setCode(digits(value).slice(0, 6))}
                  editable={busy !== "verify"}
                  placeholder="000000"
                  placeholderTextColor="#aaa69d"
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  maxLength={6}
                  style={[styles.input, styles.codeInput]}
                  accessibilityLabel="인증번호"
                />
                <View style={styles.timerRow}>
                  <Text style={styles.timer}>유효시간 {formatCountdown(validFor)}</Text>
                  <Pressable disabled={Boolean(busy) || resendIn > 0} onPress={() => void requestCode(true)} hitSlop={10}>
                    <Text style={[styles.resend, (Boolean(busy) || resendIn > 0) && styles.disabledText]}>
                      {resendIn > 0 ? "재전송 (" + resendIn + "초)" : "재전송"}
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : null}

            {error ? <View style={styles.error}><MaterialCommunityIcons name="alert-circle-outline" size={19} color={colors.danger} /><Text style={styles.errorText}>{error}</Text></View> : null}
            {notice ? <View style={styles.notice}><MaterialCommunityIcons name="check-circle-outline" size={19} color={colors.success} /><Text style={styles.noticeText}>{notice}</Text></View> : null}

            <Button
              label={codeSent ? "인증하고 시작하기" : "인증번호 받기"}
              loading={busy === (codeSent ? "verify" : "send")}
              disabled={!canSubmit || Boolean(busy)}
              onPress={() => codeSent ? void submitCode() : void requestCode(false)}
              style={styles.submit}
            />
          </View>

          <View style={styles.kakaoInfo}>
            <MaterialCommunityIcons name="chat-outline" size={22} color="#3c1e1e" />
            <Text style={styles.kakaoText}>카카오 로그인은 안전한 네이티브 콜백 연결 후 제공됩니다. 지금은 전화번호로 동일한 계정과 데이터를 이용할 수 있어요.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", padding: spacing.xl, paddingVertical: spacing.xxxl },
  brandMark: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", marginBottom: spacing.lg },
  brandText: { color: colors.white, fontSize: 30, fontWeight: "900" },
  eyebrow: { color: colors.brand, fontSize: type.caption, fontWeight: "900", letterSpacing: 1.4 },
  title: { color: colors.ink, fontSize: 38, lineHeight: 44, fontWeight: "900", marginTop: spacing.sm, letterSpacing: -1.4 },
  subtitle: { color: colors.muted, fontSize: type.body, marginTop: spacing.md, marginBottom: spacing.xl },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: spacing.xl },
  cardTitle: { color: colors.ink, fontSize: type.heading, fontWeight: "900", marginBottom: spacing.lg },
  label: { color: colors.ink, fontSize: type.detail, fontWeight: "700", marginBottom: spacing.sm },
  inputRow: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.paper, paddingRight: spacing.md },
  input: { flex: 1, minHeight: 54, paddingHorizontal: spacing.lg, color: colors.ink, fontSize: type.body },
  inputLocked: { color: colors.muted },
  edit: { color: colors.brand, fontSize: type.detail, fontWeight: "800" },
  validation: { color: colors.danger, fontSize: type.caption, marginTop: spacing.sm },
  codeLabel: { marginTop: spacing.lg },
  codeInput: { flex: 0, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, backgroundColor: colors.paper, fontSize: 25, fontWeight: "800", letterSpacing: 8, textAlign: "center" },
  timerRow: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm },
  timer: { color: colors.muted, fontSize: type.caption },
  resend: { color: colors.brand, fontSize: type.caption, fontWeight: "800" },
  disabledText: { opacity: 0.45 },
  error: { flexDirection: "row", gap: spacing.sm, backgroundColor: colors.dangerSoft, borderRadius: radius.sm, padding: spacing.md, marginTop: spacing.lg },
  errorText: { flex: 1, color: colors.danger, fontSize: type.detail, lineHeight: 20 },
  notice: { flexDirection: "row", gap: spacing.sm, backgroundColor: colors.successSoft, borderRadius: radius.sm, padding: spacing.md, marginTop: spacing.lg },
  noticeText: { flex: 1, color: colors.success, fontSize: type.detail, lineHeight: 20 },
  submit: { marginTop: spacing.lg },
  kakaoInfo: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, backgroundColor: "#fff8bf", borderRadius: radius.md, padding: spacing.lg, marginTop: spacing.lg },
  kakaoText: { flex: 1, color: "#574d22", fontSize: type.caption, lineHeight: 19 }
});
