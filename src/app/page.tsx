import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, LockKeyhole, ScanLine, ShieldCheck } from "lucide-react";
import styles from "./home.module.css";

export default function HomePage() {
  return (
    <div className={styles.page}>
      <div className={styles.grid}>
        <section className={styles.intro} aria-labelledby="home-title">
          <div className={styles.brand}>
            <Image src="/logo.svg" alt="" width={48} height={48} priority />
            <span>Tathya</span>
          </div>
          <div className={styles.introCopy}>
            <div className={styles.eyebrow}><ScanLine size={15} aria-hidden /> Fact &amp; credibility engine</div>
            <h1 id="home-title">Question Everything.<br /><span>Verify Before You Believe.</span></h1>
            <p className={styles.description}>
              Tathya helps you examine information, question suspicious claims, and understand the credibility of content circulating across the internet.
            </p>
            <p className={styles.how}>Paste a link or describe a claim to explore the evidence behind it.</p>
            <p className={styles.tagline}><span /> Think critically. Check the facts. Stay informed.</p>
          </div>
          <div className={styles.art} aria-hidden="true">
            <div className={styles.ringOuter}><div className={styles.ringInner}><ShieldCheck /></div></div>
          </div>
        </section>
        <section className={styles.panel} aria-labelledby="access-title">
          <div className={styles.panelIcon}><ShieldCheck size={23} aria-hidden /></div>
          <h2 id="access-title">Access Tathya</h2>
          <p className={styles.panelLead}>Choose how you want to continue.</p>
          <div className={styles.authLinks}>
            <Link className={styles.primary} href="/auth?next=%2Fverify">
              Sign In <ArrowRight size={18} aria-hidden />
            </Link>
            <Link className={styles.secondary} href="/auth?tab=register&next=%2Fverify">
              Sign Up <ArrowUpRight size={18} aria-hidden />
            </Link>
          </div>
          <div className={styles.divider}><span /> <span>Private access</span> <span /></div>
          <div className={styles.privateBox}>
            <div className={styles.privateHeading}>
              <LockKeyhole size={18} aria-hidden />
              <span>Ninja Mode</span>
              <span className={styles.status}>Unavailable</span>
            </div>
            <p>Ninja Mode is not available yet.</p>
            <button type="button" disabled className={styles.ninja}>Enter Ninja Mode</button>
          </div>
          <Link className={styles.workspaceLink} href="/verify">Open verification workspace <ArrowRight size={15} aria-hidden /></Link>
        </section>
      </div>
    </div>
  );
}
