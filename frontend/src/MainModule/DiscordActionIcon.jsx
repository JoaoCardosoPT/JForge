const drawings = {
  message: <path d="M20 15a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  reaction: <><circle cx="12" cy="12" r="9" /><path d="M8 14c2 3 6 3 8 0m-8-5h.1m7.8 0h.1" /></>,
  thread: <path d="m10 3-3 18m10-18-3 18M4 9h16M3 15h16" />,
  archive: <><path d="M4 8v12h16V8M3 4h18v4H3zM10 12h4" /></>,
  'member-add': <><circle cx="9" cy="7" r="3" /><path d="M2 20v-2c0-5 14-5 14 0v2m3-13v6m-3-3h6" /></>,
  'member-remove': <><circle cx="9" cy="7" r="3" /><path d="M2 20v-2c0-5 14-5 14 0v2m0-10h6" /></>,
};

export default function DiscordActionIcon({ name, size = 18 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{drawings[name]}</svg>;
}
