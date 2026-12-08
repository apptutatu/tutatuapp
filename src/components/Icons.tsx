const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
export const I = {
  home: <svg viewBox="0 0 24 24"><path {...P} d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" /></svg>,
  chat: <svg viewBox="0 0 24 24"><path {...P} d="M4 5h16v11H9l-5 4z" /></svg>,
  cal: <svg viewBox="0 0 24 24"><rect {...P} x="4" y="5" width="16" height="15" rx="3" /><path {...P} d="M4 10h16M9 3v4M15 3v4" /></svg>,
  users: <svg viewBox="0 0 24 24"><circle {...P} cx="9" cy="8" r="3.5" /><path {...P} d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .7 3.2 2.5 3.6 5.2" /></svg>,
  user: <svg viewBox="0 0 24 24"><circle {...P} cx="12" cy="8" r="4" /><path {...P} d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>,
  chart: <svg viewBox="0 0 24 24"><path {...P} d="M4 20h16M7 16v-5M12 16V6M17 16v-8" /></svg>,
  spark: <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" /></svg>,
  back: <svg viewBox="0 0 24 24" width="22" height="22"><path {...P} strokeWidth={2.4} d="M19 12H5M11 6l-6 6 6 6" /></svg>,
  check: <svg viewBox="0 0 24 24" width="20" height="20"><path {...P} strokeWidth={2.6} d="M5 12l5 5 9-10" /></svg>,
  plus: <svg viewBox="0 0 24 24" width="20" height="20"><path {...P} strokeWidth={2.6} d="M12 5v14M5 12h14" /></svg>,
  wa: <svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.1-1.2c0-.1-.2-.2-.5-.3z" /></svg>,
}
