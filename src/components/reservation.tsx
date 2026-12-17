import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { ArrowRight, CalendarDays, Check, Clock3, Scissors } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { createBooking } from '@/lib/salon.functions';
import { formatPrice, type Service } from '@/lib/salon';

export function useCustomer() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => { setUser(session?.user ?? null); setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, ready };
}
function GoogleMark() { return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }
export function AuthForm() {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [message, setMessage] = useState('');
  const auth = useMutation({ mutationFn: async (form: FormData) => {
    const email = String(form.get('email')); const password = String(form.get('password'));
    if (mode === 'reset') { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/account' }); if (error) throw error; return 'Check your email for a password reset link.'; }
    if (mode === 'register') { const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + '/account' } }); if (error) throw error; return data.session ? '' : 'Check your email to confirm your account, then sign in.'; }
    const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; return '';
  }, onSuccess: setMessage });
  const oauth = useMutation({ mutationFn: async (provider: 'google' | 'lovable') => { const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin }); if (result.error) throw result.error; } });
  return <div className="auth-form"><div className="auth-social"><Button variant="outline" className="google-button" disabled={oauth.isPending} onClick={() => oauth.mutate('google')}><GoogleMark/>Continue with Google</Button><Button variant="outline" disabled={oauth.isPending} onClick={() => oauth.mutate('lovable')}><LovableMark className="size-[18px]"/>Continue with Lovable</Button></div><div className="divider-label"><span>or continue with email</span></div><form onSubmit={(event) => { event.preventDefault(); setMessage(''); auth.mutate(new FormData(event.currentTarget)); }}><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label>{mode !== 'reset' && <label>Password<input name="password" type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={8} required placeholder="At least 8 characters"/></label>}<Button className="w-full" disabled={auth.isPending} type="submit">{auth.isPending ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : 'Send reset link'}<ArrowRight size={16}/></Button></form>{(auth.error || oauth.error) && <p role="alert" className="text-destructive">{(auth.error ?? oauth.error)?.message}</p>}{message && <p role="status">{message}</p>}<div className="auth-switch"><button onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setMessage(''); auth.reset(); }}>{mode === 'register' ? 'Already have an account? Sign in' : 'New here? Create an account'}</button><button onClick={() => { setMode('reset'); setMessage(''); auth.reset(); }}>Forgot password?</button></div></div>;
}
export function Reservation({ open, onOpenChange, services, initialId }: { open: boolean; onOpenChange: (open: boolean) => void; services: Service[]; initialId: number | null }) {
  const { user } = useCustomer();
  const [selectedId, setSelectedId] = useState<number | null>(initialId);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const save = useServerFn(createBooking);
  const booking = useMutation({ mutationFn: save, onSuccess: async (result) => { if (!result.ok) { setError(result.message); return; } setConfirmed(true); await queryClient.invalidateQueries({ queryKey: ['account'] }); }, onError: (err) => setError(err.message) });
  useEffect(() => { if (open) { setSelectedId(initialId ?? services[0]?.id ?? null); setConfirmed(false); setError(''); booking.reset(); } }, [open, initialId]);
  const selected = services.find((service) => service.id === selectedId);
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="reservation-dialog"><div className="dialog-emblem"><Scissors size={22}/></div><DialogTitle>{confirmed ? 'See you at the salon.' : user ? 'Make time for yourself.' : 'Your next great hair day.'}</DialogTitle><DialogDescription>{confirmed ? 'Your appointment is confirmed. You can find the details and manage it in My appointments.' : user ? 'Choose your service and a time that works for you.' : 'Sign in or create an account to reserve your appointment.'}</DialogDescription>{confirmed ? <div className="booking-success"><Check size={38}/><Button onClick={() => onOpenChange(false)}>Done</Button></div> : !user ? <AuthForm/> : <form className="reservation-form" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); setError(''); const time = String(form.get('startTime')); if (!selectedId) return; booking.mutate({ data: { serviceId: selectedId, customerName: String(form.get('customerName')), startTime: new Date(time).toISOString(), trap: String(form.get('trap') ?? '') } }); }}><label>Your service<select value={selectedId ?? ''} onChange={(event) => setSelectedId(Number(event.target.value))} required>{services.map((service) => <option key={service.id} value={service.id}>{service.name} — {formatPrice(service.price)}</option>)}</select></label>{selected && <div className="reservation-summary"><Scissors size={20}/><strong>{selected.name}</strong><span><Clock3 size={14}/>{selected.duration_minutes} min</span><b>{formatPrice(selected.price)}</b></div>}<label>Your name<input name="customerName" autoComplete="name" required maxLength={100} placeholder="Full name"/></label><label>Date and time<input type="datetime-local" name="startTime" required min={new Date(Date.now() + 60000).toLocaleString('sv').slice(0,16).replace(' ', 'T')}/></label><label className="hidden" aria-hidden="true">Leave this empty<input name="trap" tabIndex={-1} autoComplete="off"/></label>{error && <p role="alert" className="text-destructive">{error}</p>}<Button type="submit" className="w-full" disabled={booking.isPending || !selected}>{booking.isPending ? 'Reserving…' : 'Confirm appointment'}<CalendarDays size={17}/></Button><p className="form-note">Times are checked when you confirm. Overlapping appointments cannot be reserved.</p></form>}</DialogContent></Dialog>;
}
