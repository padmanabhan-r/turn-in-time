// App shell. Each slot is filled by its feature component; the layout and
// styling follow the design tokens once they land.

type Slot = { key: string; label: string };

const SLOTS: Slot[] = [
  { key: "partner", label: "Partner" },
  { key: "typed", label: "Your reply" },
  { key: "replies", label: "Suggested replies" },
  { key: "keys-saved", label: "Keys saved" },
  { key: "status", label: "Status" },
  { key: "history", label: "Conversation history" },
  { key: "settings", label: "Settings" },
  { key: "profile", label: "Profile" },
  { key: "on-screen-keys", label: "On-screen keys" },
  { key: "scanning", label: "Switch scanning" },
  { key: "demo", label: "Demo conversation" },
];

export default function Home() {
  return (
    <main className="shell">
      <h1>Turn In Time</h1>
      {SLOTS.map((slot) => (
        <section key={slot.key} className="shell__slot" aria-label={slot.label} data-slot={slot.key}>
          <h2>{slot.label}</h2>
        </section>
      ))}
    </main>
  );
}
