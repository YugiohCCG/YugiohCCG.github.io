import PrintTitle from "../components/PrintTitle";
import { useMemo, useState } from "react";
import Link from "../components/SiteLink";
import cardsData from "../data/cards.json";
import usePageMeta from "../hooks/usePageMeta";
import useRemoteJson from "../hooks/useRemoteJson";
import type { ReleaseArtifact, ReleaseClient, ReleaseManifest } from "../types/website";
import { asset } from "../utils/assets";

const androidRelease = "https://github.com/YugiohCCG/YugiohCCG.github.io/releases/download/ccg-android-v0.3";

const GROUP_DETAILS: Record<ReleaseArtifact["group"], { label: string; description: string; icon: string }> = {
  installer: { label: "Recommended Installer", description: "Everything required in one guided setup.", icon: "window" },
  database: { label: "Database", description: "Card records and game data.", icon: "database" },
  scripts: { label: "Scripts", description: "Card effects used by the duel engine.", icon: "code" },
  strings: { label: "Archetype Strings", description: "Custom archetype names used by MDPro4.", icon: "code" },
  banlist: { label: "Banlist", description: "The current CCG format restrictions.", icon: "shield" },
  arts: { label: "Card Arts", description: "Artwork displayed throughout Omega.", icon: "image" },
  pics: { label: "Full Card Images", description: "Readable, full-resolution card renders.", icon: "cards" },
  holograms: { label: "Holograms", description: "Duel-field card projections.", icon: "sparkle" },
};

const CLIENTS: Record<ReleaseClient, {
  eyebrow: string;
  blurb: string;
  installerTitle: string;
  installerCaption: string;
  installerCopy: string;
  groups: ReleaseArtifact["group"][];
  stepsTitle: string;
  stepsCopy: string;
  finish: string;
  paths: ReadonlyArray<readonly [string, string, string]>;
}> = {
  omega: {
    eyebrow: "Omega distribution",
    blurb: "Install every card, script, image, hologram, and format rule needed to play in YGO Omega.",
    installerTitle: "Omega Installer",
    installerCaption: "OMEGA / INSTALL",
    installerCopy: "Close YGO Omega and select its game folder. Setup downloads the database, Lua scripts, banlist, and card images and holograms.",
    groups: ["database", "scripts", "banlist", "arts", "pics", "holograms"],
    stepsTitle: "Install in six steps",
    stepsCopy: "Extract every numbered archive part, then place each component in its matching Omega folder.",
    finish: "Restart YGO Omega, then select the CCG database if prompted.",
    paths: [
      ["Database", "CCG_v1.db", String.raw`C:\Program Files (x86)\YGO Omega\YGO Omega_Data\Files\Databases`],
      ["Scripts", "CCG_Scripts.zip", String.raw`C:\Program Files (x86)\YGO Omega\YGO Omega_Data\Files\Scripts`],
      ["Card Arts", "YGO_Omega_Images_v*.zip", String.raw`C:\Program Files (x86)\YGO Omega\YGO Omega_Data\Files\Arts`],
      ["Full Card Images", "YGO_Omega_Pics_v*.zip", String.raw`C:\Program Files (x86)\YGO Omega\YGO Omega_Data\Files\Pics`],
      ["Holograms", "YGO_Omega_Holograms_v*.zip", String.raw`C:\Program Files (x86)\YGO Omega\YGO Omega_Data\Files\Holograms`],
      ["Banlist", "CCG_Banlist.lflist.conf", String.raw`C:\Program Files (x86)\YGO Omega\YGO Omega_Data\Files\Banlists`],
    ],
  },
  mdpro4: {
    eyebrow: "MDPro4 distribution",
    blurb: "Install every card, script, image, archetype string, and format rule needed to play in MDPro4.",
    installerTitle: "MDPro4 Installer",
    installerCaption: "MDPRO4 / INSTALL",
    installerCopy: "Close MDPro4 and select its game folder. Offline setup includes the database, Lua scripts, card strings, banlist, artwork, and nine CCG bots for Solo mode. To get the bots with the updater, download it again: older copies only update the cards.",
    groups: ["database", "scripts", "strings", "banlist", "pics"],
    stepsTitle: "Install in five steps",
    stepsCopy: "Extract every numbered archive part, then place each component in the MDPro4 Expansions folder.",
    finish: "Restart MDPro4, then enable the CCG expansion if prompted.",
    paths: [
      ["Database", "CCG_MDPro4.cdb", String.raw`<MDPro4>\Expansions`],
      ["Scripts", "CCG_MDPro4_Scripts.zip", String.raw`<MDPro4>\Expansions\script`],
      ["Full Card Images", "MDPro4_Pics_v*.zip", String.raw`<MDPro4>\Expansions\pics`],
      ["Archetype Strings", "strings.conf", String.raw`<MDPro4>\Expansions`],
      ["Banlist", "CCG_Banlist.lflist.conf", String.raw`<MDPro4>\Expansions`],
    ],
  },
};

const formatBytes = (bytes: number) => {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${value.toFixed(unit > 1 ? 1 : 0)} ${units[unit]}`;
};

const formatDate = (value?: string) => value
  ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
  : "Unknown";

const clientOf = (file: ReleaseArtifact): ReleaseClient => file.client ?? "omega";

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    phone: <><rect x="5" y="2" width="14" height="20" rx="3" /><path d="M10 18h4" /></>,
    download: <><path d="M12 3v11" /><path d="m7.5 10 4.5 4.5 4.5-4.5" /><path d="M4 18v2h16v-2" /></>,
    copy: <><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
    window: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M7 6.5h.01M10 6.5h.01" /></>,
    database: <><ellipse cx="12" cy="5" rx="7" ry="3" /><path d="M5 5v7c0 1.7 3.1 3 7 3s7-1.3 7-3V5M5 12v7c0 1.7 3.1 3 7 3s7-1.3 7-3v-7" /></>,
    code: <><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" /></>,
    shield: <path d="M12 3 5 6v5c0 4.6 2.8 8.2 7 10 4.2-1.8 7-5.4 7-10V6l-7-3Z" />,
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m3 17 5-5 4 4 3-3 6 6" /></>,
    cards: <><rect x="7" y="3" width="12" height="17" rx="2" /><path d="M7 7H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h8" /></>,
    sparkle: <><path d="m12 2 1.5 5.5L19 9l-5.5 1.5L12 16l-1.5-5.5L5 9l5.5-1.5L12 2Z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <path d="m9 18 6-6-6-6" />,
  };
  return <svg className="download-icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return <button type="button" className={`download-copy${copied ? " is-copied" : ""}`} onClick={copy} aria-label={`${label}: ${value}`}><Icon name={copied ? "check" : "copy"} /><span>{copied ? "Copied" : label}</span></button>;
}

function DownloadButton({ file }: { file: ReleaseArtifact }) {
  const [progress, setProgress] = useState<number | null>(null);
  const downloadUrl = file.url ?? asset(file.path);
  const download = async () => {
    setProgress(0);
    try {
      const response = await fetch(downloadUrl);
      if (!response.ok || !response.body) { setProgress(null); window.location.assign(downloadUrl); return; }
      const reader = response.body.getReader();
      const chunks: BlobPart[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.byteLength;
        setProgress(Math.min(100, Math.round((received / file.bytes) * 100)));
      }
      const url = URL.createObjectURL(new Blob(chunks));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.path.split("/").pop() ?? file.label;
      anchor.click();
      URL.revokeObjectURL(url);
      setProgress(null);
    } catch {
      setProgress(null);
      window.location.assign(downloadUrl);
    }
  };
  return <button type="button" className="download-action" onClick={download} disabled={progress != null}>
    <Icon name="download" /><span>{progress == null ? "Download" : `Downloading ${progress}%`}</span>
    {progress != null && <i style={{ width: `${progress}%` }} />}
  </button>;
}

function ArtifactRow({ file }: { file: ReleaseArtifact }) {
  return <article className="download-file">
    <div className="download-file-main"><div className="download-file-type"><Icon name="download" /></div><div className="download-file-name"><strong>{file.label}</strong><span>{file.path.split("/").pop()} · {formatBytes(file.bytes)}</span></div><DownloadButton file={file} /></div>
    <details className="download-verification"><summary>Checksum</summary><div className="download-hash"><span>SHA-256</span><code title={file.sha256}>{file.sha256}</code><CopyButton value={file.sha256} label="Copy hash" /></div></details>
  </article>;
}

export default function Downloads() {
  usePageMeta();
  const [saved, setSaved] = useState(false);
  const [client, setClient] = useState<ReleaseClient>("omega");
  const { data: manifest, loading, error } = useRemoteJson<ReleaseManifest>("data/release-manifest.json");
  const view = CLIENTS[client];
  const grouped = useMemo(() => {
    const groups = new Map<ReleaseArtifact["group"], ReleaseArtifact[]>();
    for (const file of manifest?.files ?? []) {
      if (clientOf(file) !== client) continue;
      groups.set(file.group, [...(groups.get(file.group) ?? []), file]);
    }
    return groups;
  }, [manifest, client]);
  const installer = grouped.get("installer")?.[0];
  const manualGroups = view.groups.filter((group) => grouped.has(group));
  const manualFiles = manualGroups.flatMap((group) => grouped.get(group) ?? []);
  const manualSize = manualFiles.reduce((total, file) => total + file.bytes, 0);

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(cardsData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "CCG-Custom-Database.json"; anchor.click();
    URL.revokeObjectURL(url); setSaved(true);
  };

  return <div className="downloads-page">
    <section className="downloads-hero anim-rise">
      <div className="downloads-hero-glow" aria-hidden="true" />
      <div className="downloads-hero-top">
        <div><p className="downloads-eyebrow"><span /> {view.eyebrow}</p><PrintTitle as="h1" caption="READY TO / PLAY">CCG Downloads</PrintTitle><p>{view.blurb}</p></div>
        {manifest && <div className="downloads-release"><span>Current release</span><strong>{manifest.version}</strong><small>Updated {formatDate(manifest.released_at)}</small></div>}
      </div>
      <div className="downloads-client-toggle" role="tablist" aria-label="Download client">
        <button type="button" role="tab" aria-selected={client === "omega"} className={client === "omega" ? "is-active" : ""} onClick={() => setClient("omega")}>YGO Omega</button>
        <button type="button" role="tab" aria-selected={client === "mdpro4"} className={client === "mdpro4" ? "is-active" : ""} onClick={() => setClient("mdpro4")}>MDPro4</button>
      </div>
      {loading && <div className="downloads-notice" role="status">Loading the latest release…</div>}
      {Boolean(error) && <div className="downloads-notice is-error">Release metadata could not be loaded.</div>}
      {installer && <div className="downloads-installer">
        <div className="downloads-installer-mark"><Icon name="window" /></div>
        <div className="downloads-installer-copy"><PrintTitle as="h2" caption={view.installerCaption}>{view.installerTitle}</PrintTitle><p>{view.installerCopy}</p><div className="downloads-requirements"><span><Icon name="check" /> Windows</span><span><Icon name="check" /> {formatBytes(installer.bytes)}</span></div></div>
        <div className="downloads-installer-actions">
          <div className="downloads-installer-buttons">
            <a className="download-action is-hero" href={installer.url ?? asset(installer.path)}><Icon name="download" /> Download for Windows</a>
            <a className="download-action is-hero is-updater" href={`https://github.com/YugiohCCG/YugiohCCG.github.io/releases/download/ccg-update-feed/CCG_${client}_Updater.exe`}><Icon name="download" /> Download updater</a>
          </div>
          <div className="downloads-installer-links">
            <CopyButton value={installer.sha256} label="Copy SHA-256" />
            <Link to="/releases">Release notes <Icon name="arrow" /></Link>
          </div>
        </div>
      </div>}
      {client === "mdpro4" && (
        <section className="downloads-installer" aria-label="Android downloads">
          <div className="downloads-installer-mark"><Icon name="phone" /></div>
          <div className="downloads-installer-copy">
            <PrintTitle as="h2" caption="MDPRO4 / ANDROID">Android installer</PrintTitle>
            <p>Install the APK and tap Save CCG expansion, or download the .ypk directly. In MDPro4, import the .ypk from Downloads and check the CCG banlist.</p>
            <div className="downloads-requirements">
              <span>Android 8+</span><span>Beta 0.3</span><span>172 MB each</span>
            </div>
          </div>
          <div className="downloads-installer-actions">
            <div className="downloads-installer-buttons">
              <a className="download-action is-hero" href={androidRelease + "/CCG-Installer-Android.apk"}>
                <Icon name="download" /> Download Android APK
              </a>
              <a className="download-action is-hero is-updater" href={androidRelease + "/CCG-MDPro4.ypk"}>
                <Icon name="download" /> Download expansion (.ypk)
              </a>
            </div>
            <div className="downloads-installer-links">
              <CopyButton value="cd75c2bf6db653525535cb591e254ea133baf61ee9250888db9faad3e0abcc16" label="APK SHA-256" />
              <CopyButton value="62ae8862c32aded7ab6906fa3e7c5d43c101c01605f83b72dabf37110deefa5a" label="YPK SHA-256" />
            </div>
          </div>
        </section>
      )}
      {!installer && client === "mdpro4" && !loading && <div className="downloads-notice" role="status">The MDPro4 installer EXE is produced when the release is compiled with Inno Setup. Manual files remain available below.</div>}
      {manifest && <div className="downloads-stats"><div><strong>{manifest.card_count}</strong><span>Playable cards</span></div><div><strong>{manifest.monster_count}</strong><span>Monsters</span></div><div><strong>{manualFiles.length}</strong><span>Verified files</span></div><div><strong>SHA-256</strong><span>Checksums included</span></div></div>}
    </section>

    {manualGroups.length > 0 && <section className="downloads-section anim-rise anim-delay-1" id="manual-downloads">
      <header className="downloads-section-head"><div><p className="downloads-eyebrow">Manual package</p><PrintTitle as="h2" caption="MANUAL / PACKAGE">Choose individual files</PrintTitle><p>Download individual components.</p></div><div className="downloads-section-tools"><span>{manualFiles.length} files · {formatBytes(manualSize)}</span><button type="button" onClick={handleDownloadJson}><Icon name="download" /> Export card JSON</button></div></header>
      {saved && <div className="downloads-saved" role="status"><Icon name="check" /> JSON export started as <code>CCG-Custom-Database.json</code>.</div>}
      <div className="downloads-groups">{manualGroups.map((group) => {
        const files = grouped.get(group) ?? [];
        const detail = GROUP_DETAILS[group];
        return <section className={`download-group is-${group}`} key={group}><header><div className="download-group-icon"><Icon name={detail.icon} /></div><div><h3>{detail.label}</h3><p>{detail.description}</p></div><span>{files.length} {files.length === 1 ? "file" : "parts"}</span></header><div className="download-group-files">{files.map((file) => <ArtifactRow key={file.path} file={file} />)}</div></section>;
      })}</div>
    </section>}

    <section className="downloads-section downloads-install-guide">
      <header className="downloads-section-head"><div><p className="downloads-eyebrow">Manual setup</p><PrintTitle as="h2" caption="PLAYER / GUIDE">{view.stepsTitle}</PrintTitle><p>{view.stepsCopy}</p></div><span className="downloads-guide-badge">{client === "omega" ? "Default Windows paths" : "MDPro4 Expansions folder"}</span></header>
      <ol className="downloads-steps">{view.paths.map(([label, file, path], index) => <li key={label}><div className="downloads-step-number">{String(index + 1).padStart(2, "0")}</div><div className="downloads-step-copy"><span>{label}</span><strong>{file}</strong><div><code>{path}</code><CopyButton value={path} /></div></div></li>)}</ol>
      <div className="downloads-restart"><span><Icon name="check" /></span><div><strong>Finish the installation</strong><p>{view.finish}</p></div></div>
    </section>

    <section className="downloads-section downloads-help">
      <header className="downloads-section-head"><div><p className="downloads-eyebrow">Support</p><PrintTitle as="h2" caption="HELP / DESK">Troubleshooting</PrintTitle><p></p></div></header>
      <div className="downloads-faq">
        {client === "omega" ? <>
          <details><summary>Omega is installed somewhere else <Icon name="arrow" /></summary><p>Choose the folder containing <code>YGO Omega.exe</code> in the installer, or replace the root shown in the manual paths.</p></details>
          <details><summary>Cards appear without images or holograms <Icon name="arrow" /></summary><p>Confirm every numbered ZIP part was extracted into its matching folder, then restart Omega.</p></details>
          <details><summary>Scarstech Circuit victory text is missing <Icon name="arrow" /></summary><p>Back up <code>YGO Omega_Data\Files\Bundles\strdata.conf</code>, then append <code>!victory 0x24 Victory by the effect of &quot;Scarstech Circuit&quot;</code> once.</p></details>
        </> : <>
          <details><summary>MDPro4 is installed somewhere else <Icon name="arrow" /></summary><p>Choose the folder containing <code>MDPro4.exe</code> in the installer, then place manual files in that folder&apos;s <code>Expansions</code> directory.</p></details>
          <details><summary>Cards appear without images <Icon name="arrow" /></summary><p>Confirm every numbered <code>MDPro4_Pics_v*.zip</code> part was extracted into <code>Expansions\pics</code>, then restart MDPro4.</p></details>
          <details><summary>Custom archetypes have no names <Icon name="arrow" /></summary><p>Copy <code>strings.conf</code> into <code>Expansions</code>. MDPro4 reads custom set names from that file.</p></details>
        </>}
        <details><summary>How do I verify a download? <Icon name="arrow" /></summary><p>Compute its SHA-256 hash and compare it with the value beside the file. A mismatch means the download is incomplete or stale.</p></details>
      </div>
    </section>
  </div>;
}
