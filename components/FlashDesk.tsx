"use client";

import { useEffect, useState } from "react";
import { useLang } from "./LangProvider";
import { fill, t, translateMessage } from "@/lib/i18n";
import { flashBoard, listGrantedPorts, portLabel, requestBoardPort, serialSupported } from "@/lib/webflash";

type FirmwareState = { ok: boolean; files: Record<string, boolean> };
type BoardState = {
  connected: boolean;
  serialReady: boolean;
  driverProblem: boolean;
  ports: Array<{ path: string; name: string }>;
  detail: string;
};

export function FlashDesk() {
  const { lang, copy } = useLang();
  const [firmware, setFirmware] = useState<FirmwareState | null>(null);
  const [board, setBoard] = useState<BoardState | null>(null);
  const [port, setPort] = useState("");
  const [webPorts, setWebPorts] = useState<SerialPort[]>([]);
  const [webPort, setWebPort] = useState<SerialPort | null>(null);
  const [useBrowserSerial, setUseBrowserSerial] = useState(false);
  const [log, setLog] = useState<string>(copy.looking);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  async function refreshServerBoard() {
    const response = await fetch("/api/flash/ports", { cache: "no-store" });
    const next = (await response.json()) as BoardState;
    setBoard(next);
    setPort((current) => current || next.ports[0]?.path || "");
    return next;
  }

  async function refreshBrowserBoard() {
    const ports = await listGrantedPorts();
    setWebPorts(ports);
    setWebPort((current) => current && ports.includes(current) ? current : ports[0] || null);
    setBoard({
      connected: ports.length > 0,
      serialReady: ports.length > 0,
      driverProblem: false,
      ports: ports.map((item, index) => ({ path: String(index), name: portLabel(item) })),
      detail: ports.length ? copy.browserReady : copy.connectPrompt,
    });
  }

  useEffect(() => {
    setLog((current) => (current === t("en").looking || current === t("ar").looking ? copy.looking : current));
  }, [copy.looking]);

  useEffect(() => {
    const browserSerial = serialSupported();
    setUseBrowserSerial(browserSerial);
    fetch("/api/firmware").then((response) => response.json()).then(setFirmware).catch(() => setFirmware({ ok: false, files: {} }));

    if (browserSerial) {
      refreshBrowserBoard().catch(() => setBoard({ connected: false, serialReady: false, driverProblem: false, ports: [], detail: copy.scanFailed }));
      const onChange = () => {
        refreshBrowserBoard().catch(() => undefined);
      };
      navigator.serial.addEventListener("connect", onChange);
      navigator.serial.addEventListener("disconnect", onChange);
      return () => {
        navigator.serial.removeEventListener("connect", onChange);
        navigator.serial.removeEventListener("disconnect", onChange);
      };
    }

    refreshServerBoard().catch(() => setBoard({ connected: false, serialReady: false, driverProblem: false, ports: [], detail: copy.scanFailed }));
    let scanning = false;
    const timer = setInterval(() => {
      if (scanning) return;
      scanning = true;
      refreshServerBoard().catch(() => undefined).finally(() => {
        scanning = false;
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [copy.browserReady, copy.connectPrompt, copy.scanFailed]);

  async function connectBoard(allPorts = false) {
    setBusy(true);
    try {
      const next = await requestBoardPort(allPorts);
      setWebPort(next);
      await refreshBrowserBoard();
      setWebPort(next);
      setLog(copy.detected);
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotFoundError") setLog(copy.connectCancelled);
      else setLog(error instanceof Error ? error.message : copy.scanFailed);
    } finally {
      setBusy(false);
    }
  }

  async function repair() {
    setBusy(true);
    setLog(copy.repairAsk);
    try {
      const response = await fetch("/api/flash/repair", { method: "POST" });
      const result = await response.json();
      setBoard(result.board);
      setLog(result.ok ? translateMessage(result.board.detail, lang) : result.error || copy.repairFailed);
    } catch (error) {
      setLog(error instanceof Error ? error.message : copy.repairError);
    } finally {
      setBusy(false);
    }
  }

  async function flash() {
    if (useBrowserSerial) {
      if (!webPort) {
        setLog(copy.connectPrompt);
        return;
      }
      setBusy(true);
      setProgress(8);
      setLog(copy.writingBrowser);
      try {
        await flashBoard(
          webPort,
          (line) => {
            if (!line) setLog("");
            else setLog((current) => `${current}\n${line}`.trim());
          },
          setProgress,
        );
        setLog((current) => `${current}\n${copy.flashDone}`.trim());
      } catch (error) {
        setProgress(0);
        setLog(error instanceof Error ? error.message : copy.flashFailed);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!port) {
      setLog(copy.noCom);
      return;
    }
    setBusy(true);
    setProgress(15);
    setLog(fill(copy.writing, { port }));
    try {
      const response = await fetch("/api/flash/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ port }),
      });
      const result = await response.json();
      setProgress(result.ok ? 100 : 0);
      setLog(result.ok ? result.log || copy.flashDone : result.error || copy.flashFailed);
    } catch (error) {
      setLog(error instanceof Error ? error.message : copy.flashFailed);
    } finally {
      setBusy(false);
    }
  }

  const canFlash = Boolean(firmware?.ok && (useBrowserSerial ? webPort : board?.serialReady));

  return (
    <section className="desk-page">
      <p className="kicker">ESP32-C3 SuperMini</p>
      <h1 className="mt-2 text-5xl">{copy.flash}</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted">{useBrowserSerial ? copy.flashLeadBrowser : copy.flashLead}</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-3xl">{copy.board}</h2>
          <p className="mt-3 text-sm">{board?.detail ? translateMessage(board.detail, lang) : copy.scanning}</p>
          <p className="mt-2 text-sm text-muted">{board?.connected ? copy.detected : copy.notDetected}</p>
          {useBrowserSerial ? (
            <div className="mt-4 grid gap-3">
              {webPorts.length ? (
                <label className="block">
                  <span className="label">{copy.usbPort}</span>
                  <select
                    className="field"
                    value={webPort ? String(webPorts.indexOf(webPort)) : ""}
                    onChange={(event) => setWebPort(webPorts[Number(event.target.value)] || null)}
                  >
                    {webPorts.map((item, index) => <option key={portLabel(item) + index} value={index}>{portLabel(item)}</option>)}
                  </select>
                </label>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <button className="btn btn-fill" disabled={busy} onClick={() => connectBoard(false)}>{copy.connectBoard}</button>
                <button className="btn" disabled={busy} onClick={() => connectBoard(true)}>{copy.showAllPorts}</button>
              </div>
              {!serialSupported() ? <p className="text-sm text-muted">{copy.needChrome}</p> : null}
            </div>
          ) : null}
          {!useBrowserSerial && board?.ports.length ? (
            <label className="mt-4 block">
              <span className="label">{copy.comPort}</span>
              <select className="field" value={port} onChange={(event) => setPort(event.target.value)}>
                {board.ports.map((item) => <option key={item.path} value={item.path}>{item.path} · {item.name}</option>)}
              </select>
            </label>
          ) : null}
          {!useBrowserSerial && board?.driverProblem ? (
            <div className="mt-4 grid gap-3">
              <p className="text-sm text-muted">{copy.driverHelp}</p>
              <button className="btn btn-fill" disabled={busy} onClick={repair}>{busy ? copy.waitingWindows : copy.repairDriver}</button>
            </div>
          ) : null}
          {!useBrowserSerial && typeof navigator !== "undefined" && !serialSupported() ? (
            <p className="mt-3 text-sm text-muted">{copy.needChrome}</p>
          ) : null}
          <p className="mt-4 text-sm">{firmware == null ? copy.checkingFirmware : firmware.ok ? copy.firmwareReady : copy.firmwareMissing}</p>
          <p className="mt-2 text-sm text-muted">{copy.flashSetup}</p>
          <button className="btn btn-fill mt-4" disabled={busy || !canFlash} onClick={flash}>{busy ? copy.flashing : copy.flashBoard}</button>
          <div className="bar mt-4"><span style={{ width: `${progress}%` }} /></div>
        </div>
        <div className="card p-5">
          <h2 className="text-3xl">{copy.log}</h2>
          <pre className="mono mt-3 max-h-80 overflow-auto whitespace-pre-wrap text-xs text-muted">{log}</pre>
        </div>
      </div>
    </section>
  );
}
