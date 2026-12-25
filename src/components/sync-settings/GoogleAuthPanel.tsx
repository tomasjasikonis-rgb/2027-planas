import { useState } from 'react';
import { Check, ExternalLink, LogIn, LogOut, MailPlus, ShieldCheck, X } from 'lucide-react';
import type { AuthUserInfo, RoomSecurityMeta } from '../../lib/firebase';

interface GoogleAuthPanelProps {
  firebaseAvailable: boolean;
  authUser: AuthUserInfo | null;
  authBusy: boolean;
  authError: string;
  needsStandaloneBrowser: boolean;
  onSignInGoogle: () => Promise<boolean>;
  onSignOutGoogle: () => Promise<void>;
  roomCode: string;
  roomSecurityMeta: RoomSecurityMeta | null;
  isRoomOwner: boolean;
  onInvitePartnerEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onRemoveInvitedEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
}

export function GoogleAuthPanel({
  firebaseAvailable,
  authUser,
  authBusy,
  authError,
  needsStandaloneBrowser,
  onSignInGoogle,
  onSignOutGoogle,
  roomCode,
  roomSecurityMeta,
  isRoomOwner,
  onInvitePartnerEmail,
  onRemoveInvitedEmail,
}: GoogleAuthPanelProps) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteNotice, setInviteNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!firebaseAvailable) return null;

  const isEmbeddedFrame =
    typeof window !== 'undefined' && window.self !== window.top;
  const standaloneHref =
    typeof window !== 'undefined' ? window.location.href : 'https://2027-planas.vercel.app/';

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteBusy(true);
    setInviteNotice(null);
    const res = await onInvitePartnerEmail(inviteEmail);
    setInviteBusy(false);
    if (res.ok) {
      setInviteEmail('');
      setInviteNotice({
        type: 'ok',
        text: 'Partnerio el. paštas pridėtas! Kai prisijungs su šia „Google“ paskyra, kambarys atsivers automatiškai.',
      });
    } else {
      setInviteNotice({
        type: 'err',
        text: res.error ?? 'Nepavyko išsaugoti pakvietimo.',
      });
    }
  };

  return (
    <div
      className="p-3.5 rounded-2xl border space-y-3"
      style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" style={{ color: authUser ? 'var(--rest)' : 'var(--accent)' }} />
          „Google“ paskyra ir apsauga
        </span>
        {authUser && (
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void onSignOutGoogle()}
            className="btn-ghost !py-1 !px-2.5 !text-xs"
          >
            <LogOut className="w-3.5 h-3.5" />
            Atsijungti
          </button>
        )}
      </div>

      {!authUser ? (
        <div className="space-y-2.5">
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Prisijunkite su „Google“ paskyra, kad bendras kambarys debesyje būtų apsaugotas ir prieinamas tik jums bei pakviestam partneriui.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignInGoogle()}
              className="btn-primary !py-2 !px-3.5 text-xs"
            >
              <LogIn className="w-3.5 h-3.5" />
              {authBusy ? 'Jungiama...' : 'Prisijungti su „Google“'}
            </button>
            {(isEmbeddedFrame || needsStandaloneBrowser) && (
              <a
                href={standaloneHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost !py-2 !px-3 text-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Atidaryti naršyklėje ir prisijungti
              </a>
            )}
          </div>
          {authError && (
            <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
              {authError}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            {authUser.photoURL ? (
              <img
                src={authUser.photoURL}
                alt={authUser.displayName || 'Paskyra'}
                className="w-8 h-8 rounded-full border object-cover shrink-0"
                style={{ borderColor: 'var(--border-strong)' }}
                referrerPolicy="no-referrer"
              />
            ) : (
              <span
                className="w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold shrink-0"
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent)' }}
              >
                {(authUser.displayName || authUser.email || 'G')[0].toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate">
                {authUser.displayName || 'Prisijungta su „Google“'}
              </p>
              <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {authUser.email}
                {roomSecurityMeta && (
                  <> · {isRoomOwner ? 'Kambario savininkas' : 'Kambario narys'} ({roomSecurityMeta.memberUids.length}/2)</>
                )}
              </p>
            </div>
          </div>

          {roomCode && isRoomOwner && roomSecurityMeta && (
            <div className="pt-2.5 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
              <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                Partnerio prieiga prie kambario „{roomCode}“
              </p>
              <form onSubmit={(e) => void handleInviteSubmit(e)} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="partneris@gmail.com"
                  className="input-field !py-1.5 text-xs flex-1"
                  disabled={inviteBusy}
                />
                <button
                  type="submit"
                  disabled={inviteBusy || !inviteEmail.trim()}
                  className="btn-primary !py-1.5 !px-3 text-xs whitespace-nowrap"
                >
                  <MailPlus className="w-3.5 h-3.5" />
                  {inviteBusy ? 'Saugoma...' : 'Pakviesti'}
                </button>
              </form>

              {roomSecurityMeta.invitedEmails.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {roomSecurityMeta.invitedEmails.map((em) => (
                    <span
                      key={em}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px]"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                    >
                      <Check className="w-3 h-3" style={{ color: 'var(--rest)' }} />
                      {em}
                      <button
                        type="button"
                        onClick={() => void onRemoveInvitedEmail(em)}
                        className="opacity-70 hover:opacity-100 cursor-pointer"
                        title="Pašalinti pakvietimą"
                        aria-label={`Pašalinti ${em}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {inviteNotice && (
                <p
                  className="text-[11px] font-medium"
                  style={{ color: inviteNotice.type === 'ok' ? 'var(--rest)' : 'var(--danger)' }}
                >
                  {inviteNotice.text}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
