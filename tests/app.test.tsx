import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EVENT_CONFIG } from "@/config/event";
import { TimerApp } from "@/components/TimerApp";

// Mock native <dialog> methods in JSDOM (JSDOM doesn't implement showModal/close natively)
function installDialogPolyfill() {
  if (typeof HTMLDialogElement === "undefined") return;
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  }
}

vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn(async () => "data:image/png;base64,MOCK_QR"),
  },
}));

describe("TimerApp UI integration flows", () => {
  beforeEach(() => {
    installDialogPolyfill();
    window.localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-27T09:00:00.000Z"));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function renderHydrated() {
    const view = render(<TimerApp />);
    // Flush queueMicrotask client hydration
    await act(async () => {
      await Promise.resolve();
    });
    return view;
  }

  it("renders event branding, default 03:00:00 duration, presets, and rejects 00:00:00", async () => {
    await renderHydrated();

    expect(screen.getByText(/MLH HACK DAY/i)).toBeTruthy();
    expect(screen.getByText(/IDEATE\./i)).toBeTruthy();
    expect(screen.getByText(/BUILD\./i)).toBeTruthy();
    expect(screen.getByText(/INNOVATE\./i)).toBeTruthy();

    const hoursInput = screen.getByLabelText("Hours") as HTMLInputElement;
    const minutesInput = screen.getByLabelText("Minutes") as HTMLInputElement;
    const secondsInput = screen.getByLabelText("Seconds") as HTMLInputElement;

    expect(hoursInput.value).toBe("03");
    expect(minutesInput.value).toBe("00");
    expect(secondsInput.value).toBe("00");

    // Zero duration must show alert and remain on Setup
    fireEvent.change(hoursInput, { target: { value: "00" } });
    fireEvent.click(screen.getByRole("button", { name: /Start Countdown/i }));

    expect(screen.getByRole("alert").textContent).toMatch(/greater than 00:00:00/i);
    expect(screen.getByLabelText("Hours")).toBeTruthy();

    // Preset selection sets 01:00:00
    fireEvent.click(screen.getByRole("button", { name: "1 h" }));
    expect(hoursInput.value).toBe("01");
    expect(minutesInput.value).toBe("00");
    expect(secondsInput.value).toBe("00");
  });

  it("runs complete flow: Setup -> Launch -> GO -> Running -> Pause/Adjust/Cancel Reset -> Final 10s -> Completion + QR", async () => {
    await renderHydrated();

    const hoursInput = screen.getByLabelText("Hours");
    const minutesInput = screen.getByLabelText("Minutes");
    const secondsInput = screen.getByLabelText("Seconds");

    fireEvent.change(hoursInput, { target: { value: "00" } });
    fireEvent.change(minutesInput, { target: { value: "00" } });
    fireEvent.change(secondsInput, { target: { value: "14" } });

    // Open Session Options and configure 2s prestart + submission URL
    fireEvent.click(screen.getByRole("button", { name: /Session Options/i }));
    fireEvent.change(screen.getByLabelText(/Launch Countdown/i), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText(/Project Submission URL/i), {
      target: { value: "https://mlh-hackday-seusl.devpost.com" },
    });

    // Start countdown -> enters Launch Screen
    fireEvent.click(screen.getByRole("button", { name: /Start Countdown/i }));
    expect(screen.getByText("GET READY")).toBeTruthy();
    expect(screen.getByText("00:00:14")).toBeTruthy();

    // Advance 2s -> enters Running Screen with GO! overlay and full 00:00:14 intact
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("GO!")).toBeTruthy();
    // 14s remaining initializes directly at the <=1 minute warning level without dumping stale banners
    expect(screen.getByText("FINAL MINUTE — PREPARE SUBMISSION")).toBeTruthy();

    // Advance 1.2s so GO overlay ends and we're at ~00:00:13
    await act(async () => {
      vi.advanceTimersByTime(1200);
    });
    expect(screen.queryByText("GO!")).toBeNull();

    // Pause -> PAUSED indicator appears
    fireEvent.click(screen.getByRole("button", { name: /Pause/i }));
    expect(screen.getByText("PAUSED")).toBeTruthy();

    // Adjust +1 min then -1 min while paused
    fireEvent.click(screen.getByRole("button", { name: "Add 1 minute" }));
    expect(screen.getByLabelText(/01 minutes/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Subtract 1 minute" }));
    expect(screen.getByLabelText(/00 minutes/i)).toBeTruthy();

    // Open Reset confirmation and cancel -> session preserved
    fireEvent.click(screen.getByRole("button", { name: /Reset timer/i }));
    expect(screen.getByText(/Reset Active Session\?/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Keep Current Session/i }));
    expect(screen.getByText("PAUSED")).toBeTruthy();

    // Resume and advance into Final 10 seconds
    fireEvent.click(screen.getByRole("button", { name: /Resume/i }));
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText(/FINAL COUNTDOWN — SUBMIT YOUR PROJECTS/i)).toBeTruthy();

    // Advance past remaining ~9s -> Completion screen with QR code
    await act(async () => {
      vi.advanceTimersByTime(10_000);
      await Promise.resolve();
    });
    expect(screen.getByText("TIME'S UP!")).toBeTruthy();
    expect(screen.getByText("HACKING HAS ENDED")).toBeTruthy();
    expect(screen.getByText("00:00:00")).toBeTruthy();
    expect(screen.getByText("THANK YOU, INNOVATORS!")).toBeTruthy();
    expect(
      screen.getByAltText(/QR code for project submission at https:\/\/mlh-hackday-seusl\.devpost\.com/i)
    ).toBeTruthy();
  });

  it("isolates 30s Demo mode from overwriting localStorage competition state", async () => {
    await renderHydrated();

    // Persist initial idle state check
    const before = window.localStorage.getItem(EVENT_CONFIG.storageKey);

    fireEvent.click(screen.getByRole("button", { name: /30s Demo/i }));
    expect(screen.getByText("DEMO REHEARSAL")).toBeTruthy();
    expect(screen.getByText("GET READY")).toBeTruthy();

    // Storage must not contain a demo running/prestart session
    const after = window.localStorage.getItem(EVENT_CONFIG.storageKey);
    expect(after).toBe(before);
  });
});
