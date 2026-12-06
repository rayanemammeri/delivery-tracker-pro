/** Application de commande fictive (interface réaliste, marque générique). Pilotée par l'image f. */
import React from 'react';
import { interpolate } from 'remotion';
import { Burger, Fries, Drink, Sushi, Pizza, Bowl, Check } from './Icons';
import { Tap, SCREEN_W } from './Phone';
import { prog, easeOut, easeInOut, pop } from '../../animations/easing';

const G = '#06a84f';
const INK = '#0f172a';
const SUB = '#64748b';

// Calendrier de l'interface (images relatives au début de l'interface)
export const APP_T = {
  tapIcon: 22,
  open: 24,
  list: 40,
  tapResto: 100,
  resto: 106,
  add1: 134,
  add2: 156,
  add3: 176,
  tapCart: 200,
  cart: 206,
  tapValidate: 248,
  pay: 254,
  tapPay: 296,
  processing: 300,
  confirmed: 326,
  end: 380,
};

const HomeScreen: React.FC<{ f: number }> = ({ f }) => {
  const icons = ['#f97316', '#3b82f6', '#a855f7', '#ef4444', '#14b8a6', '#eab308', '#6366f1', '#ec4899', '#0ea5e9', G, '#f43f5e', '#84cc16'];
  const names = ['Photos', 'Météo', 'Musique', 'Agenda', 'Cartes', 'Notes', 'Réglages', 'Messages', 'Mail', 'Repas', 'Santé', 'Plans'];
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg,#1e3a8a,#0f172a 60%,#064e3b)' }}>
      <div style={{ position: 'absolute', top: 110, left: 0, right: 0, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', rowGap: 30, padding: '0 22px' }}>
        {icons.map((c, i) => (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: `linear-gradient(150deg, ${c}, ${c}cc)`, boxShadow: '0 4px 10px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: i === 9 && f >= APP_T.tapIcon && f < APP_T.tapIcon + 6 ? 'scale(0.9)' : undefined }}>
              {i === 9 ? (
                <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"><path d="M5 8h14l-1 13H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
              ) : (
                <div style={{ width: 26, height: 26, borderRadius: 8, border: '3px solid rgba(255,255,255,0.85)' }} />
              )}
            </div>
            <div style={{ color: '#fff', fontSize: 12.5, fontWeight: 500 }}>{names[i]}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const restaurants = [
  { name: 'Le Comptoir Burger', meta: '4,8 ★ · 20–30 min · 1,49 €', art: <Burger size={110} />, bg: '#fde7c7' },
  { name: 'Sushi Hana', meta: '4,7 ★ · 25–35 min · 0,99 €', art: <Sushi size={110} />, bg: '#ffe4e6' },
  { name: 'Pizza Nonna', meta: '4,6 ★ · 30–40 min · 1,99 €', art: <Pizza size={110} />, bg: '#fee2e2' },
  { name: 'Green Bowl', meta: '4,9 ★ · 15–25 min · 0,49 €', art: <Bowl size={110} />, bg: '#dcfce7' },
];

const ListScreen: React.FC<{ f: number }> = ({ f }) => {
  const scroll = interpolate(f, [APP_T.list + 8, APP_T.list + 32, APP_T.tapResto - 24, APP_T.tapResto - 6], [0, -150, -150, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut });
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#fff', paddingTop: 58 }}>
      <div style={{ padding: '6px 20px 0' }}>
        <div style={{ fontSize: 13, color: SUB, fontWeight: 600 }}>Livrer à</div>
        <div style={{ fontSize: 19, color: INK, fontWeight: 700 }}>12 rue des Lilas ▾</div>
        <div style={{ marginTop: 12, height: 44, borderRadius: 22, background: '#f1f5f9', display: 'flex', alignItems: 'center', padding: '0 16px', color: SUB, fontSize: 15 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={SUB} strokeWidth="2.4"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span style={{ marginLeft: 10 }}>Plats, restaurants, cuisines</span>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          {['Burgers', 'Sushi', 'Pizza', 'Healthy'].map((c, i) => (
            <div key={c} style={{ padding: '8px 14px', borderRadius: 18, background: i === 0 ? INK : '#f1f5f9', color: i === 0 ? '#fff' : INK, fontSize: 14, fontWeight: 600 }}>{c}</div>
          ))}
        </div>
      </div>
      <div style={{ position: 'absolute', top: 218, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      <div style={{ transform: `translateY(${scroll}px)`, padding: '10px 20px 0' }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: INK, marginBottom: 12 }}>Populaires près de chez vous</div>
        {restaurants.map((r, i) => {
          const pressed = i === 0 && f >= APP_T.tapResto && f < APP_T.tapResto + 6;
          return (
            <div key={r.name} style={{ marginBottom: 18, transform: pressed ? 'scale(0.97)' : undefined }}>
              <div style={{ height: 132, borderRadius: 16, background: r.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
                {r.art}
                <div style={{ position: 'absolute', left: 12, top: 12, background: G, color: '#fff', fontSize: 12, fontWeight: 700, padding: '4px 9px', borderRadius: 10 }}>{i === 0 ? 'Livraison offerte' : 'Promo'}</div>
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, color: INK, marginTop: 8 }}>{r.name}</div>
              <div style={{ fontSize: 13.5, color: SUB }}>{r.meta}</div>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
};

const menu = [
  { name: 'Classic Burger', desc: 'Bœuf, cheddar, salade, sauce maison', price: '11,90 €', art: <Burger size={78} />, add: APP_T.add1 },
  { name: 'Frites maison', desc: 'Pommes de terre fraîches', price: '3,50 €', art: <Fries size={78} />, add: APP_T.add2 },
  { name: 'Citronnade', desc: 'Citron pressé, menthe', price: '3,00 €', art: <Drink size={78} />, add: APP_T.add3 },
];

const RestoScreen: React.FC<{ f: number }> = ({ f }) => {
  const count = menu.filter((m) => f >= m.add).length;
  const cartIn = prog(f, APP_T.add1, 12, easeOut);
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#fff' }}>
      <div style={{ height: 230, background: 'linear-gradient(135deg,#fbbf24,#f97316)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', position: 'relative' }}>
        <Burger size={190} style={{ marginBottom: -20 }} />
      </div>
      <div style={{ padding: '30px 20px 0' }}>
        <div style={{ fontSize: 25, fontWeight: 800, color: INK }}>Le Comptoir Burger</div>
        <div style={{ fontSize: 14, color: SUB, marginTop: 4 }}>4,8 ★ (2 340) · 20–30 min · 1,2 km</div>
        <div style={{ height: 1, background: '#e2e8f0', margin: '16px 0' }} />
        {menu.map((m) => {
          const added = f >= m.add;
          const p = pop(f, m.add, 14);
          return (
            <div key={m.name} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 16.5, fontWeight: 700, color: INK }}>{m.name}</div>
                <div style={{ fontSize: 13, color: SUB, margin: '2px 0 4px' }}>{m.desc}</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: INK }}>{m.price}</div>
              </div>
              <div style={{ position: 'relative', width: 92, height: 92, borderRadius: 14, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {m.art}
                <div style={{ position: 'absolute', right: -6, bottom: -6, width: 34, height: 34, borderRadius: 17, background: added ? G : '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: added ? '#fff' : INK, fontSize: 22, fontWeight: 700, transform: `scale(${added ? 0.8 + 0.2 * p : 1})` }}>
                  {added ? '1' : '+'}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 30, height: 58, borderRadius: 29, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 22px', color: '#fff', fontSize: 17, fontWeight: 700, transform: `translateY(${(1 - cartIn) * 120}px) scale(${f >= APP_T.tapCart && f < APP_T.tapCart + 6 ? 0.97 : 1})` }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 28, height: 28, borderRadius: 14, background: G, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>{count}</span>
          Voir le panier
        </span>
        <span>{['0,00', '11,90', '15,40', '18,40'][count]} €</span>
      </div>
    </div>
  );
};

const CartScreen: React.FC<{ f: number }> = ({ f }) => (
  <div style={{ position: 'absolute', inset: 0, background: '#fff', paddingTop: 70 }}>
    <div style={{ padding: '0 22px' }}>
      <div style={{ fontSize: 26, fontWeight: 800, color: INK }}>Votre panier</div>
      <div style={{ fontSize: 14, color: SUB, marginBottom: 18 }}>Le Comptoir Burger</div>
      {menu.map((m) => (
        <div key={m.name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
          <div style={{ width: 54, height: 54, borderRadius: 12, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{React.cloneElement(m.art, { size: 46 })}</div>
          <div style={{ flex: 1, fontSize: 16, fontWeight: 600, color: INK }}>1 × {m.name}</div>
          <div style={{ fontSize: 15, color: INK }}>{m.price}</div>
        </div>
      ))}
      {[['Sous-total', '18,40 €'], ['Frais de service', '1,49 €'], ['Livraison', 'Offerte']].map(([a, b]) => (
        <div key={a} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, color: SUB, marginTop: 12 }}>
          <span>{a}</span>
          <span>{b}</span>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19, fontWeight: 800, color: INK, marginTop: 14 }}>
        <span>Total</span>
        <span>19,89 €</span>
      </div>
      <div style={{ marginTop: 18, padding: 14, borderRadius: 14, background: '#f0fdf4', color: '#166534', fontSize: 14, fontWeight: 600, display: 'flex', gap: 8, alignItems: 'center' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2.4"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        Livraison estimée : 25–35 min
      </div>
    </div>
    <div style={{ position: 'absolute', left: 16, right: 16, bottom: 30, height: 58, borderRadius: 29, background: G, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 18, fontWeight: 700, transform: `scale(${f >= APP_T.tapValidate && f < APP_T.tapValidate + 6 ? 0.97 : 1})` }}>
      Valider le panier
    </div>
  </div>
);

const PayScreen: React.FC<{ f: number }> = ({ f }) => {
  const processing = f >= APP_T.processing && f < APP_T.confirmed;
  const done = prog(f, APP_T.confirmed, 26, easeOut);
  const spin = (f - APP_T.processing) * 14;
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#fff', paddingTop: 70 }}>
      <div style={{ padding: '0 22px', opacity: 1 - done }}>
        <div style={{ fontSize: 26, fontWeight: 800, color: INK }}>Paiement</div>
        <div style={{ marginTop: 20, padding: 18, borderRadius: 18, background: 'linear-gradient(135deg,#1e293b,#334155)', color: '#fff', height: 170, position: 'relative' }}>
          <div style={{ width: 44, height: 32, borderRadius: 6, background: 'linear-gradient(135deg,#fde68a,#d97706)' }} />
          <div style={{ position: 'absolute', bottom: 46, left: 18, fontSize: 20, letterSpacing: 3, fontFamily: '"DejaVu Sans Mono", monospace' }}>•••• •••• •••• 4242</div>
          <div style={{ position: 'absolute', bottom: 18, left: 18, fontSize: 13, opacity: 0.8 }}>CARTE BANCAIRE · 09/29</div>
        </div>
        <div style={{ marginTop: 18, fontSize: 15, color: SUB }}>Adresse de livraison</div>
        <div style={{ fontSize: 16, fontWeight: 600, color: INK }}>12 rue des Lilas, 3e étage</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19, fontWeight: 800, color: INK, marginTop: 22 }}>
          <span>Total</span>
          <span>19,89 €</span>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 30, height: 58, borderRadius: 29, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 18, fontWeight: 700, opacity: 1 - done, transform: `scale(${f >= APP_T.tapPay && f < APP_T.tapPay + 6 ? 0.97 : 1})` }}>
        {processing ? (
          <svg width="28" height="28" viewBox="0 0 28 28" style={{ transform: `rotate(${spin}deg)` }}><circle cx="14" cy="14" r="11" stroke="rgba(255,255,255,0.3)" strokeWidth="3.5" fill="none" /><path d="M14 3 A11 11 0 0 1 25 14" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" /></svg>
        ) : (
          'Payer 19,89 €'
        )}
      </div>
      {done > 0 && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: done, background: '#fff' }}>
          <Check size={130} progress={prog(f, APP_T.confirmed, 24, easeOut)} color={G} />
          <div style={{ fontSize: 26, fontWeight: 800, color: INK, marginTop: 22 }}>Commande confirmée</div>
          <div style={{ fontSize: 15, color: SUB, marginTop: 6 }}>N° 48291 · Arrivée estimée 21:12</div>
        </div>
      )}
    </div>
  );
};

/** Interface complète : écran d'accueil → liste → restaurant → panier → paiement → confirmation. */
export const OrderApp: React.FC<{ f: number }> = ({ f }) => {
  const openP = prog(f, APP_T.open, 14, easeOut);
  const slide = (start: number) => (1 - prog(f, start, 14, easeInOut)) * SCREEN_W;
  const cartUp = (1 - prog(f, APP_T.cart, 14, easeOut)) * 844;
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <HomeScreen f={f} />
      {f >= APP_T.open && (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${0.2 + 0.8 * openP})`, transformOrigin: '70% 52%', opacity: Math.min(1, openP * 2), borderRadius: (1 - openP) * 40, overflow: 'hidden' }}>
          <ListScreen f={f} />
          {f >= APP_T.resto && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${slide(APP_T.resto)}px)` }}><RestoScreen f={f} /></div>}
          {f >= APP_T.cart && <div style={{ position: 'absolute', inset: 0, transform: `translateY(${cartUp}px)`, borderRadius: 24, boxShadow: '0 -10px 30px rgba(0,0,0,0.15)' }}><CartScreen f={f} /></div>}
          {f >= APP_T.pay && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${slide(APP_T.pay)}px)` }}><PayScreen f={f} /></div>}
        </div>
      )}
      <Tap x={275} y={420} t={f - APP_T.tapIcon} />
      <Tap x={200} y={420} t={f - APP_T.tapResto} />
      <Tap x={352} y={482} t={f - APP_T.add1} />
      <Tap x={352} y={606} t={f - APP_T.add2} />
      <Tap x={352} y={730} t={f - APP_T.add3} />
      <Tap x={195} y={785} t={f - APP_T.tapCart} />
      <Tap x={195} y={785} t={f - APP_T.tapValidate} />
      <Tap x={195} y={785} t={f - APP_T.tapPay} />
    </div>
  );
};
