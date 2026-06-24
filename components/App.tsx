"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { getSupabase, type Insight } from "@/lib/supabase";

type Screen = "home" | "browse" | "digest" | "settings";
type CaptureMode = "text" | "link" | "image" | "voice";
type CaptureStep = "input" | "processing" | "result";

interface ConfettiParticle {
  id: number;
  x: string;
  sz: number;
  color: string;
  dur: string;
  del: string;
}

const CONFETTI_COLORS = ["#15192b", "#3d4461", "#667eea", "#a5b4fc", "#c4b5fd", "#6b7280"];

// ── SVG Icons ────────────────────────────────────────────────
const IconSearch = ({ size = 18, stroke = "#c8cdd8" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2.2">
    <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" />
  </svg>
);
const IconGrid = ({ size = 14, stroke = "#7a8099" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" />
  </svg>
);
const IconLines = ({ size = 14, stroke = "#7a8099" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2">
    <path d="M4 6h16M4 12h16M4 18h10" />
  </svg>
);
const IconSettings = ({ size = 14, stroke = "#7a8099" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);
const IconBack = ({ size = 14, stroke = "#7a8099" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2.2">
    <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
  </svg>
);
const IconImage = ({ size = 14, stroke = "#a4abc4" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2">
    <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
  </svg>
);
const IconMic = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);
const IconHome = ({ stroke = "#c8cdd8" }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9,22 9,12 15,12 15,22" />
  </svg>
);

// ── Icon Button ───────────────────────────────────────────────
const IconBtn = ({
  onClick, children, title,
}: {
  onClick?: () => void; children: React.ReactNode; title?: string;
}) => (
  <button
    onClick={onClick}
    title={title}
    style={{
      width: 34, height: 34, borderRadius: 10, border: "1px solid #e8e9ef",
      background: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
      cursor: "pointer", transition: "border-color .15s", flexShrink: 0,
    }}
    onMouseEnter={e => (e.currentTarget.style.borderColor = "#15192b")}
    onMouseLeave={e => (e.currentTarget.style.borderColor = "#e8e9ef")}
  >
    {children}
  </button>
);

// ── Main App ──────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [isMobile, setIsMobile] = useState(false);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [homeQuery, setHomeQuery] = useState("");
  const [browseQuery, setBrowseQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  // Capture
  const [showCapture, setShowCapture] = useState(false);
  const [captureStep, setCaptureStep] = useState<CaptureStep>("input");
  const [captureMode, setCaptureMode] = useState<CaptureMode>("text");
  const [captureInput, setCaptureInput] = useState("");
  const [captureImageData, setCaptureImageData] = useState<{ base64: string; mime: string } | null>(null);
  const [captureResult, setCaptureResult] = useState<{ title: string; tags: string[] } | null>(null);
  const [editableTitle, setEditableTitle] = useState("");
  const [editableTags, setEditableTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [addingTag, setAddingTag] = useState(false);

  // Settings / Digest
  const [slackWebhook, setSlackWebhook] = useState("");
  const [slackSent, setSlackSent] = useState(false);

  // Confetti
  const [confetti, setConfetti] = useState<ConfettiParticle[]>([]);

  // Voice
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    setSlackWebhook(localStorage.getItem("iv_slack") || "");
    loadInsights();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const loadInsights = async () => {
    const { data } = await getSupabase()
      .from("insights").select("*").order("created_at", { ascending: false });
    if (data) setInsights(data as Insight[]);
  };

  const openCapture = (mode: CaptureMode, input = "") => {
    setCaptureMode(mode);
    setCaptureInput(input);
    setCaptureStep("input");
    setCaptureResult(null);
    setCaptureImageData(null);
    setShowCapture(true);
    setHomeQuery("");
  };

  const handleHomeKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && homeQuery.trim()) {
      const isUrl = /^https?:\/\//i.test(homeQuery.trim());
      openCapture(isUrl ? "link" : "text", homeQuery.trim());
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const [header, base64] = dataUrl.split(",");
      const mime = header.match(/:(.*?);/)?.[1] || "image/jpeg";
      setCaptureImageData({ base64, mime });
      openCapture("image", file.name);
    };
    reader.readAsDataURL(file);
  };

  const startVoice = () => {
    openCapture("voice");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      const transcript = Array.from(e.results)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((r: any) => r[0].transcript)
        .join("");
      setCaptureInput(transcript);
    };
    rec.start();
    recognitionRef.current = rec;
  };

  const doExtract = async () => {
    setCaptureStep("processing");
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: captureMode,
          input: captureInput,
          ...(captureImageData || {}),
        }),
      });
      const data = await res.json();
      setCaptureResult(data);
      setEditableTitle(data.title || "");
      setEditableTags(data.tags || []);
      setCaptureStep("result");
    } catch {
      setCaptureStep("input");
    }
  };

  const doSave = async () => {
    if (!captureResult) return;
    const { error } = await getSupabase().from("insights").insert({
      title: editableTitle,
      tags: editableTags,
      raw: captureInput,
      source_type: captureMode,
    });
    if (error) { console.error(error); return; }

    recognitionRef.current?.stop();
    setShowCapture(false);
    await loadInsights();

    // Confetti
    const particles = Array.from({ length: 50 }, (_, i) => ({
      id: i,
      x: (Math.random() * 90 + 5).toFixed(1) + "%",
      sz: Math.round(5 + Math.random() * 8),
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      dur: (1.6 + Math.random() * 1.4).toFixed(1) + "s",
      del: (Math.random() * 0.7).toFixed(2) + "s",
    }));
    setConfetti(particles);
    setTimeout(() => setConfetti([]), 4000);
  };

  const sendToSlack = async () => {
    const webhook = localStorage.getItem("iv_slack");
    if (!webhook) { alert("Add your Slack webhook in Settings first."); return; }
    const text = insights
      .map((ins, i) => `${String(i + 1).padStart(2, "0")}. ${ins.title}`)
      .join("\n");
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    }).catch(() => {});
    setSlackSent(true);
    setTimeout(() => setSlackSent(false), 3000);
  };

  const allTags = [...new Set(insights.flatMap((i) => i.tags))];
  const filteredInsights = insights.filter((ins) => {
    const q = browseQuery.toLowerCase();
    const matchQ = !q || ins.title.toLowerCase().includes(q) || ins.tags.some((t) => t.includes(q));
    const matchT = !selectedTags.length || selectedTags.some((t) => ins.tags.includes(t));
    return matchQ && matchT;
  });

  const capMeta = {
    text: { title: "Text note", sub: "Type or paste what you just learned.", ph: "I just realized that…" },
    link: { title: "Save a link", sub: "Paste a URL — Claude extracts the insight.", ph: "https://" },
    image: { title: "Image note", sub: "Describe what the image captures.", ph: "This image shows…" },
    voice: { title: "Voice note", sub: "Your transcript is below — edit if needed.", ph: "I was thinking about…" },
  }[captureMode];

  const nav = (s: Screen) => () => { setScreen(s); setBrowseQuery(""); setSelectedTags([]); };

  const navActive = (s: Screen) => screen === s ? "#15192b" : "#c8cdd8";

  return (
    <div style={{ minHeight: "100vh", fontFamily: "'Satoshi', system-ui, sans-serif", background: "#fff", color: "#15192b", WebkitFontSmoothing: "antialiased", position: "relative" }}>

      {/* ── HOME ── */}
      {screen === "home" && (
        <div className="animate-fadeIn" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "60px 28px 80px", position: "relative" }}>

          {/* Desktop top-right nav */}
          {!isMobile && (
            <div style={{ position: "fixed", top: 20, right: 20, display: "flex", gap: 6, zIndex: 10 }}>
              <IconBtn onClick={nav("browse")} title="Browse"><IconGrid /></IconBtn>
              <IconBtn onClick={nav("digest")} title="Digest"><IconLines /></IconBtn>
              <IconBtn onClick={nav("settings")} title="Settings"><IconSettings /></IconBtn>
            </div>
          )}

          <div style={{ width: "100%", maxWidth: 540 }}>
            <div style={{ fontSize: 40, fontWeight: 600, color: "#15192b", letterSpacing: "0.015em", lineHeight: 1, marginBottom: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              morning, Priyansh.
            </div>
            <div style={{ fontSize: 16, color: "#a4abc4", fontWeight: 500, marginBottom: 48, letterSpacing: "-0.01em" }}>
              what did your mind collect today?
            </div>

            {/* Hero search bar */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1.5px solid #15192b", borderRadius: 18, padding: "13px 14px", background: "#fff", boxShadow: "0 6px 28px rgba(0,0,0,0.08)" }}>
              <IconSearch />
              <input
                type="text"
                placeholder="dump something here…"
                value={homeQuery}
                onChange={(e) => setHomeQuery(e.target.value)}
                onKeyDown={handleHomeKey}
                style={{ flex: 1, border: "none", background: "transparent", fontSize: 16, color: "#15192b", fontWeight: 500, minWidth: 0 }}
              />
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <label style={{ width: 32, height: 32, borderRadius: 9, border: "1px solid #e8e9ef", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }} title="Upload image">
                  <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: "none" }} />
                  <IconImage />
                </label>
                <div
                  onClick={startVoice}
                  style={{ width: 32, height: 32, borderRadius: 9, background: "#15192b", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  title="Voice note"
                >
                  <IconMic />
                </div>
              </div>
            </div>

            {/* Hint */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
              <div style={{ flex: 1, height: 1, background: "#f0f2f7" }} />
              <div style={{ fontSize: 12, fontWeight: 500, color: "#c8cdd8", whiteSpace: "nowrap" }}>paste a link or type anything</div>
              <div style={{ flex: 1, height: 1, background: "#f0f2f7" }} />
            </div>
          </div>
        </div>
      )}

      {/* ── BROWSE ── */}
      {screen === "browse" && (
        <div className="animate-fadeIn" style={{ maxWidth: 720, margin: "0 auto", padding: isMobile ? "24px 16px 100px" : "28px 24px 100px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
            <IconBtn onClick={nav("home")}><IconBack /></IconBtn>
            <div style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.03em", flex: 1 }}>Browse</div>
            <div style={{ fontSize: 13, fontWeight: 500, color: "#a4abc4" }}>{insights.length} saved</div>
          </div>

          {/* Search */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#f7f8fc", borderRadius: 13, padding: "11px 15px", marginBottom: 16, border: "1px solid #eceef5" }}>
            <IconSearch size={15} stroke="#c0c6dc" />
            <input
              type="text"
              placeholder="search insights…"
              value={browseQuery}
              onChange={(e) => setBrowseQuery(e.target.value)}
              style={{ flex: 1, border: "none", background: "transparent", fontSize: 15, color: "#15192b", fontWeight: 500 }}
            />
          </div>

          {/* Tags */}
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 22 }}>
            <button
              onClick={() => setSelectedTags([])}
              style={{ padding: "5px 13px", borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: "pointer", background: !selectedTags.length ? "#15192b" : "#f3f4f8", color: !selectedTags.length ? "#fff" : "#5a6080", border: `1px solid ${!selectedTags.length ? "#15192b" : "#eceef5"}` }}
            >All</button>
            {allTags.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  onClick={() => setSelectedTags((prev) => active ? prev.filter((t) => t !== tag) : [...prev, tag])}
                  style={{ padding: "5px 13px", borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: "pointer", background: active ? "#15192b" : "#f3f4f8", color: active ? "#fff" : "#5a6080", border: `1px solid ${active ? "#15192b" : "#eceef5"}` }}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {/* Cards */}
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2,1fr)", gap: 12 }}>
            {filteredInsights.map((ins) => {
              const expanded = expandedCard === ins.id;
              const date = new Date(ins.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
              return (
                <div
                  key={ins.id}
                  onClick={() => setExpandedCard(expanded ? null : ins.id)}
                  style={{ background: "#fff", border: "1px solid #eceef5", borderRadius: 18, padding: 20, cursor: "pointer", transition: "border-color .15s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#15192b")}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#eceef5")}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "#15192b", lineHeight: 1.45, letterSpacing: "-0.01em" }}>{ins.title}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 10 }}>
                        {ins.tags.map((t) => (
                          <span key={t} style={{ fontSize: 11, fontWeight: 500, color: "#5a6080", background: "#f3f4f8", padding: "3px 9px", borderRadius: 7 }}>{t}</span>
                        ))}
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 7, flexShrink: 0 }}>
                      <div style={{ fontSize: 11, fontWeight: 500, color: "#c8cdd8" }}>{date}</div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "#fff", background: "#15192b", padding: "3px 9px", borderRadius: 6 }}>
                        {ins.source_type.charAt(0).toUpperCase() + ins.source_type.slice(1)}
                      </div>
                    </div>
                  </div>
                  {expanded && (
                    <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #f0f2f7", fontSize: 13, color: "#7a8099", lineHeight: 1.65, fontWeight: 500 }}>
                      {ins.raw}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {filteredInsights.length === 0 && (
            <div style={{ textAlign: "center", color: "#a4abc4", fontSize: 14, fontWeight: 500, marginTop: 60 }}>
              {insights.length === 0 ? "No insights yet. Start capturing!" : "No matches found."}
            </div>
          )}
        </div>
      )}

      {/* ── DIGEST ── */}
      {screen === "digest" && (
        <div className="animate-fadeIn" style={{ maxWidth: 600, margin: "0 auto", padding: isMobile ? "24px 16px 60px" : "28px 24px 60px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <IconBtn onClick={nav("home")}><IconBack /></IconBtn>
            <div style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.03em" }}>Digest</div>
          </div>
          <div style={{ fontSize: 14, color: "#a4abc4", fontWeight: 500, marginBottom: 36 }}>
            {insights.length} insights · ready to share
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, marginBottom: 48 }}>
            {insights.map((ins, i) => (
              <div key={ins.id} style={{ display: "flex", gap: 16, alignItems: "baseline" }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#dde0ea", minWidth: 22, letterSpacing: "0.04em" }}>
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div style={{ fontSize: 15, fontWeight: 500, color: "#15192b", lineHeight: 1.5, letterSpacing: "-0.01em" }}>{ins.title}</div>
              </div>
            ))}
          </div>
          <button
            onClick={sendToSlack}
            style={{ width: "100%", background: "#15192b", color: "#fff", borderRadius: 14, padding: 16, fontWeight: 600, fontSize: 16, textAlign: "center", cursor: "pointer", border: "none", letterSpacing: "-0.01em" }}
          >
            Send to Slack
          </button>
          {slackSent && (
            <div className="animate-fadeIn" style={{ marginTop: 14, textAlign: "center", fontSize: 14, fontWeight: 500, color: "#15192b" }}>
              Sent!
            </div>
          )}
        </div>
      )}

      {/* ── SETTINGS ── */}
      {screen === "settings" && (
        <div className="animate-fadeIn" style={{ maxWidth: 480, margin: "0 auto", padding: isMobile ? "24px 16px" : "28px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 36 }}>
            <IconBtn onClick={nav("home")}><IconBack /></IconBtn>
            <div style={{ fontSize: 24, fontWeight: 600, letterSpacing: "-0.03em" }}>Settings</div>
          </div>
          <div style={{ background: "#f7f8fc", borderRadius: 18, padding: 22, border: "1px solid #eceef5" }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#c0c6dc", marginBottom: 16 }}>
              Slack Integration
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#15192b", marginBottom: 8 }}>Webhook URL</div>
            <input
              type="url"
              placeholder="https://hooks.slack.com/services/…"
              value={slackWebhook}
              onChange={(e) => setSlackWebhook(e.target.value)}
              style={{ width: "100%", border: "1.5px solid #eceef5", borderRadius: 11, padding: "12px 14px", fontSize: 14, color: "#15192b", fontWeight: 500, background: "#fff", marginBottom: 8 }}
            />
            <div style={{ fontSize: 13, color: "#a4abc4", fontWeight: 500, lineHeight: 1.55, marginBottom: 18 }}>
              Posts your insights as a numbered list to Slack.
            </div>
            <button
              onClick={() => { localStorage.setItem("iv_slack", slackWebhook); setSlackSent(true); setTimeout(() => setSlackSent(false), 2000); }}
              style={{ width: "100%", background: "#15192b", color: "#fff", borderRadius: 11, padding: 12, fontWeight: 600, fontSize: 14, cursor: "pointer", border: "none" }}
            >
              {slackSent ? "Saved!" : "Save"}
            </button>
          </div>
        </div>
      )}

      {/* ── MOBILE BOTTOM NAV ── */}
      {isMobile && (
        <nav style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "rgba(255,255,255,0.95)", backdropFilter: "blur(12px)", borderTop: "1px solid #eceef5", padding: "10px 0 22px", display: "flex", justifyContent: "space-around", zIndex: 90 }}>
          {(["home", "browse", "digest", "settings"] as Screen[]).map((s) => {
            const active = screen === s;
            const stroke = active ? "#15192b" : "#c8cdd8";
            const dot = active ? "#15192b" : "transparent";
            return (
              <div key={s} onClick={nav(s)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", padding: "2px 20px" }}>
                {s === "home" && <IconHome stroke={stroke} />}
                {s === "browse" && <IconGrid size={20} stroke={stroke} />}
                {s === "digest" && <IconLines size={20} stroke={stroke} />}
                {s === "settings" && <IconSettings size={20} stroke={stroke} />}
                <div style={{ width: 4, height: 4, borderRadius: "50%", background: dot }} />
              </div>
            );
          })}
        </nav>
      )}

      {/* ── CAPTURE MODAL ── */}
      {showCapture && (
        <div
          onClick={() => { setShowCapture(false); recognitionRef.current?.stop(); }}
          className="animate-fadeIn"
          style={{ position: "fixed", inset: 0, background: "rgba(15,18,35,0.45)", zIndex: 200, display: "flex", alignItems: isMobile ? "flex-end" : "center", justifyContent: "center" }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-slideUp"
            style={{ background: "#fff", borderRadius: isMobile ? "26px 26px 0 0" : 26, width: "100%", maxWidth: 560, padding: "24px 24px 44px" }}
          >
            <div style={{ width: 36, height: 4, background: "#eceef5", borderRadius: 4, margin: "0 auto 22px" }} />

            {/* Step: Input */}
            {captureStep === "input" && (
              <>
                <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.025em", marginBottom: 5 }}>{capMeta.title}</div>
                <div style={{ fontSize: 14, color: "#a4abc4", fontWeight: 500, marginBottom: 18 }}>{capMeta.sub}</div>
                <textarea
                  rows={4}
                  placeholder={capMeta.ph}
                  value={captureInput}
                  onChange={(e) => setCaptureInput(e.target.value)}
                  style={{ width: "100%", border: "1.5px solid #e8e9ef", borderRadius: 14, padding: 14, fontSize: 15, color: "#15192b", fontWeight: 500, background: "#fafafa", marginBottom: 14 }}
                />
                <button
                  onClick={doExtract}
                  disabled={!captureInput.trim() && captureMode !== "image"}
                  style={{ width: "100%", background: "#15192b", color: "#fff", borderRadius: 14, padding: 15, fontWeight: 600, fontSize: 15, cursor: "pointer", border: "none", opacity: (!captureInput.trim() && captureMode !== "image") ? 0.5 : 1 }}
                >
                  Extract with Claude
                </button>
              </>
            )}

            {/* Step: Processing */}
            {captureStep === "processing" && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "28px 0 34px" }}>
                <div className="animate-spin-slow" style={{ width: 52, height: 52, borderRadius: "50%", border: "3px solid #15192b", borderTopColor: "transparent", marginBottom: 22 }} />
                <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>Claude is thinking…</div>
                <div style={{ fontSize: 14, color: "#a4abc4", fontWeight: 500 }}>extracting the core insight</div>
              </div>
            )}

            {/* Step: Result */}
            {captureStep === "result" && captureResult && (
              <>
                <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#c0c6dc", marginBottom: 12 }}>Core Insight</div>
                <div style={{ background: "#fafafa", border: "1.5px solid #e8e9ef", borderRadius: 14, padding: 16, marginBottom: 14 }}>
                  <textarea
                    rows={2}
                    value={editableTitle}
                    onChange={(e) => setEditableTitle(e.target.value)}
                    style={{ width: "100%", border: "none", background: "transparent", fontSize: 16, fontWeight: 600, color: "#15192b", lineHeight: 1.45, letterSpacing: "-0.01em", resize: "none" }}
                  />
                </div>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 20, alignItems: "center" }}>
                  {editableTags.map((t) => (
                    <button
                      key={t}
                      onClick={() => setEditableTags((prev) => prev.filter((x) => x !== t))}
                      style={{ fontSize: 12, fontWeight: 500, color: "#15192b", background: "#f3f4f8", padding: "5px 12px", borderRadius: 9, border: "none", cursor: "pointer" }}
                    >
                      #{t} ×
                    </button>
                  ))}
                  {addingTag ? (
                    <input
                      autoFocus
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && newTag.trim()) {
                          setEditableTags((prev) => [...prev, newTag.trim().toLowerCase()]);
                          setNewTag(""); setAddingTag(false);
                        }
                        if (e.key === "Escape") { setNewTag(""); setAddingTag(false); }
                      }}
                      onBlur={() => { if (newTag.trim()) { setEditableTags((prev) => [...prev, newTag.trim().toLowerCase()]); } setNewTag(""); setAddingTag(false); }}
                      placeholder="tag"
                      style={{ fontSize: 12, fontWeight: 500, color: "#15192b", background: "#f3f4f8", padding: "5px 12px", borderRadius: 9, border: "1.5px dashed #e8e9ef", width: 70 }}
                    />
                  ) : (
                    <button
                      onClick={() => setAddingTag(true)}
                      style={{ fontSize: 12, fontWeight: 500, color: "#c0c6dc", background: "#f7f8fc", padding: "5px 12px", borderRadius: 9, border: "1.5px dashed #e8e9ef", cursor: "pointer" }}
                    >
                      + tag
                    </button>
                  )}
                </div>
                <button
                  onClick={doSave}
                  style={{ width: "100%", background: "#15192b", color: "#fff", borderRadius: 14, padding: 15, fontWeight: 600, fontSize: 15, cursor: "pointer", border: "none" }}
                >
                  Save Insight
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── CONFETTI ── */}
      {confetti.length > 0 && (
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 400, overflow: "hidden" }}>
          {confetti.map((p) => (
            <div
              key={p.id}
              style={{
                position: "absolute", top: -12, left: p.x,
                width: p.sz, height: p.sz,
                background: p.color, borderRadius: 3,
                animation: `confettiFall ${p.dur} ${p.del} cubic-bezier(.215,.61,.355,1) forwards`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
