import { useRouter } from "next/router";
import { useState } from "react";

export default function Share() {
  const router = useRouter();
  const { id } = router.query;
  const [copied, setCopied] = useState(false);

  const viewLink = typeof window !== "undefined"
    ? `${window.location.origin}/view/${id}`
    : "";

  function copyLink() {
    navigator.clipboard.writeText(viewLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function shareLink() {
    if (navigator.share) {
      navigator.share({
        title: "You have an AR message!",
        text: "Someone sent you an AR video message. Open to see them in your room!",
        url: viewLink,
      });
    } else {
      copyLink();
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.successIcon}>✓</div>
      <div style={styles.title}>Message ready!</div>
      <div style={styles.subtitle}>
        Share this link. When they open it and point their phone at any surface,
        you'll appear right there in their room.
      </div>

      <div style={styles.linkBox}>
        <div style={styles.linkText}>{viewLink}</div>
      </div>

      <button style={styles.shareBtn} onClick={shareLink}>
        Share link →
      </button>

      <button style={styles.copyBtn} onClick={copyLink}>
        {copied ? "Copied!" : "Copy link"}
      </button>

      <button style={styles.newBtn} onClick={() => router.push("/record")}>
        Record another
      </button>

      <div style={styles.tip}>
        💡 Tell them to open on their phone and allow camera access
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700&family=DM+Sans:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0a0a0f; font-family: 'DM Sans', sans-serif; }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "#0a0a0f",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "48px 20px",
    color: "#fff",
    gap: "16px",
  },
  successIcon: {
    width: "72px",
    height: "72px",
    borderRadius: "50%",
    background: "rgba(90,255,160,0.12)",
    border: "2px solid #5affa0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    color: "#5affa0",
    marginBottom: "8px",
  },
  title: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "28px",
    fontWeight: 700,
    color: "#fff",
  },
  subtitle: {
    fontSize: "14px",
    color: "#666",
    textAlign: "center",
    lineHeight: 1.6,
    maxWidth: "320px",
  },
  linkBox: {
    width: "100%",
    maxWidth: "400px",
    background: "#14141f",
    border: "1px solid #2a2a3a",
    borderRadius: "16px",
    padding: "16px",
    marginTop: "8px",
  },
  linkText: {
    fontSize: "13px",
    color: "#5affa0",
    wordBreak: "break-all",
    fontFamily: "monospace",
    lineHeight: 1.5,
  },
  shareBtn: {
    width: "100%",
    maxWidth: "400px",
    padding: "18px",
    background: "#5affa0",
    color: "#0a1a0f",
    border: "none",
    borderRadius: "18px",
    fontFamily: "'Syne', sans-serif",
    fontSize: "17px",
    fontWeight: 700,
    cursor: "pointer",
  },
  copyBtn: {
    width: "100%",
    maxWidth: "400px",
    padding: "16px",
    background: "transparent",
    color: "#5affa0",
    border: "1px solid #2a2a3a",
    borderRadius: "18px",
    fontFamily: "'DM Sans', sans-serif",
    fontSize: "15px",
    cursor: "pointer",
  },
  newBtn: {
    width: "100%",
    maxWidth: "400px",
    padding: "16px",
    background: "transparent",
    color: "#555",
    border: "1px solid #1a1a2a",
    borderRadius: "18px",
    fontFamily: "'DM Sans', sans-serif",
    fontSize: "15px",
    cursor: "pointer",
  },
  tip: {
    fontSize: "13px",
    color: "#444",
    textAlign: "center",
    marginTop: "8px",
  },
};