/**
 * Tests des règles de sécurité de la base (supabase/migrations).
 * On fait tourner un vrai PostgreSQL en mémoire (PGlite) avec une imitation
 * minimale de Supabase (schéma auth, rôles anon / authenticated), puis on vérifie
 * ce que chaque type de compte peut lire ou modifier.
 */
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

// Toutes les migrations, dans l'ordre de leur nom (0001_…, 0002_…)
const MIGRATIONS = import.meta.glob<string>('../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true });

// Comme les NOUVEAUX projets Supabase : aucun droit automatique sur les tables
// (les migrations doivent tout accorder explicitement).
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text unique);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public revoke execute on functions from public;
  create publication supabase_realtime;
`;

// Identifiants fixes pour les comptes de test
const U = {
  admin: '00000000-0000-0000-0000-00000000000a',
  patronA: '00000000-0000-0000-0000-0000000000a1',
  livreurA1: '00000000-0000-0000-0000-0000000000a2',
  livreurA2: '00000000-0000-0000-0000-0000000000a3',
  patronB: '00000000-0000-0000-0000-0000000000b1',
  livreurB1: '00000000-0000-0000-0000-0000000000b2',
};
const R = { A: '10000000-0000-0000-0000-00000000000a', B: '10000000-0000-0000-0000-00000000000b' };

let db: PGlite;

/** Exécute une requête « en tant que » un utilisateur (ou anonyme si null). */
async function as<T = Record<string, unknown>>(user: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    const res = await tx.query<T>(sql, params);
    return res.rows;
  });
}

/** Vérifie qu'une requête est refusée OU n'a touché aucune ligne. */
async function denied(user: string | null, sql: string, params: unknown[] = []): Promise<boolean> {
  try {
    const rows = await db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? '']);
      await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
      return (await tx.query(sql + ' returning 1', params)).rows;
    });
    return rows.length === 0;
  } catch {
    return true;
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const files = Object.keys(MIGRATIONS).sort();
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) await db.exec(MIGRATIONS[f]);

  // Données de départ (insérées par le super-utilisateur, comme dans le tableau de bord Supabase)
  await db.exec(`
    insert into auth.users (id, email) values
      ('${U.admin}', 'admin@test'), ('${U.patronA}', 'pa@test'), ('${U.livreurA1}', 'la1@test'),
      ('${U.livreurA2}', 'la2@test'), ('${U.patronB}', 'pb@test'), ('${U.livreurB1}', 'lb1@test');
    insert into public.restaurants (id, name) values ('${R.A}', 'Resto A'), ('${R.B}', 'Resto B');
    insert into public.profiles (id, role, restaurant_id, login, full_name, driver_number, hourly_rate) values
      ('${U.admin}', 'admin', null, 'admin', 'Admin', null, null),
      ('${U.patronA}', 'patron', '${R.A}', 'patron-a', 'Patron A', null, null),
      ('${U.livreurA1}', 'livreur', '${R.A}', 'livreur-a1', 'Livreur A1', '1', 1200),
      ('${U.livreurA2}', 'livreur', '${R.A}', 'livreur-a2', 'Livreur A2', '2', 1300),
      ('${U.patronB}', 'patron', '${R.B}', 'patron-b', 'Patron B', null, null),
      ('${U.livreurB1}', 'livreur', '${R.B}', 'livreur-b1', 'Livreur B1', '1', 1200);
  `);
});

const ids = (rows: { id: string }[]) => rows.map((r) => r.id).sort();

describe('Visiteur non connecté', () => {
  it('ne voit ni restaurants ni profils', async () => {
    expect(await denied(null, `update public.restaurants set name = 'x'`)).toBe(true);
    await expect(as(null, 'select * from public.profiles')).rejects.toThrow();
    await expect(as(null, 'select * from public.restaurants')).rejects.toThrow();
  });
});

describe('Administrateur', () => {
  it('voit tous les comptes et tous les restaurants', async () => {
    expect((await as(U.admin, 'select id from public.profiles')).length).toBe(6);
    expect((await as(U.admin, 'select id from public.restaurants')).length).toBe(2);
  });
  it('peut créer un restaurant et modifier un compte', async () => {
    const r = await as(U.admin, `insert into public.restaurants (name) values ('Resto C') returning id`);
    expect(r.length).toBe(1);
    const u = await as(U.admin, `update public.profiles set hourly_rate = 1250 where id = $1 returning hourly_rate`, [U.livreurA1]);
    expect(u[0]).toEqual({ hourly_rate: 1250 });
  });
});

describe('Patron', () => {
  it('voit uniquement les comptes de son restaurant', async () => {
    const rows = await as<{ id: string }>(U.patronA, 'select id from public.profiles');
    expect(ids(rows)).toEqual([U.patronA, U.livreurA1, U.livreurA2].sort());
  });
  it('voit uniquement son restaurant', async () => {
    const rows = await as<{ id: string }>(U.patronA, 'select id from public.restaurants');
    expect(ids(rows)).toEqual([R.A]);
  });
  it("ne peut pas modifier les comptes, ni se donner le rôle admin", async () => {
    expect(await denied(U.patronA, `update public.profiles set hourly_rate = 9999 where id = '${U.livreurA1}'`)).toBe(true);
    expect(await denied(U.patronA, `update public.profiles set role = 'admin' where id = '${U.patronA}'`)).toBe(true);
    expect(await denied(U.patronA, `insert into public.profiles (id, role, restaurant_id, login, full_name) values ('${U.livreurB1}', 'livreur', '${R.A}', 'pirate', 'x')`)).toBe(true);
  });
  it("ne peut pas modifier son restaurant ni en créer", async () => {
    expect(await denied(U.patronA, `update public.restaurants set name = 'x' where id = '${R.A}'`)).toBe(true);
    expect(await denied(U.patronA, `insert into public.restaurants (name) values ('x')`)).toBe(true);
  });
});

describe('Livreur', () => {
  it('voit uniquement son propre profil (pas les autres livreurs)', async () => {
    const rows = await as<{ id: string }>(U.livreurA1, 'select id from public.profiles');
    expect(ids(rows)).toEqual([U.livreurA1]);
  });
  it('voit son restaurant, pas celui des autres', async () => {
    const rows = await as<{ id: string }>(U.livreurA1, 'select id from public.restaurants');
    expect(ids(rows)).toEqual([R.A]);
  });
  it('ne peut pas changer son taux horaire ni son rôle', async () => {
    expect(await denied(U.livreurA1, `update public.profiles set hourly_rate = 5000 where id = '${U.livreurA1}'`)).toBe(true);
    expect(await denied(U.livreurA1, `update public.profiles set role = 'patron' where id = '${U.livreurA1}'`)).toBe(true);
    expect(await denied(U.livreurA1, `delete from public.profiles where id = '${U.livreurA2}'`)).toBe(true);
  });
  it('password_changed() ne modifie que son propre compte', async () => {
    await as(U.livreurA1, 'select public.password_changed()');
    const rows = await db.query<{ id: string; must_change_password: boolean }>('select id, must_change_password from public.profiles where id in ($1, $2)', [U.livreurA1, U.livreurA2]);
    const m = Object.fromEntries(rows.rows.map((r) => [r.id, r.must_change_password]));
    expect(m[U.livreurA1]).toBe(false);
    expect(m[U.livreurA2]).toBe(true);
  });
});

describe('Fonction serveur admin-users (clé secrète)', () => {
  it('peut lire, créer et modifier les profils', async () => {
    const rows = await db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return (await tx.query<{ n: number }>('select count(*)::int as n from public.profiles')).rows;
    });
    expect(rows[0].n).toBeGreaterThanOrEqual(6);
    const upd = await db.transaction(async (tx) => {
      await tx.exec('set local role service_role');
      return (await tx.query(`update public.profiles set must_change_password = true where id = $1 returning id`, [U.livreurA1])).rows;
    });
    expect(upd.length).toBe(1);
  });
});

describe('Compte désactivé', () => {
  it("perd immédiatement ses droits (même un admin)", async () => {
    await db.query(`update public.profiles set active = false where id = $1`, [U.patronB]);
    const rows = await as<{ id: string }>(U.patronB, 'select id from public.profiles');
    expect(ids(rows)).toEqual([U.patronB]); // voit seulement sa propre fiche (pour afficher « compte désactivé »)
    expect((await as(U.patronB, 'select id from public.restaurants')).length).toBe(0);
    await db.query(`update public.profiles set active = true where id = $1`, [U.patronB]);
  });
});

// ═══════════════ Étape 2 : adresses de livraison partagées ═══════════════
type Order = { id: string; number: number; status: string; driver_id: string | null; created_by: string | null; started_at: string | null; delivered_at: string | null; cancelled_at: string | null; address: string };
const ins = (who: string) => as<Order>(who, `insert into public.orders (restaurant_id, address) values ($1, '12 rue des Lilas') returning *`, [R.A]);
const setStatus = (who: string, id: string, status: string) =>
  as<Order>(who, `update public.orders set status = $2 where id = $1 returning *`, [id, status]);

describe('Adresses : ajout et visibilité', () => {
  it("un livreur ajoute une adresse : numéro du jour, statut « Nouvelle », auteur forcé", async () => {
    // Même s'il essaie de tricher sur le statut ou le livreur, la base remet les bonnes valeurs.
    const [o] = await as<Order>(U.livreurA1, `insert into public.orders (restaurant_id, address, status, driver_id, created_by) values ($1, '  5 av. du Parc ', 'livree', $2, $2) returning *`, [R.A, U.livreurA2]);
    expect(o.number).toBe(1);
    expect(o.status).toBe('nouvelle');
    expect(o.driver_id).toBeNull();
    expect(o.created_by).toBe(U.livreurA1);
    expect(o.address).toBe('5 av. du Parc');
  });
  it('le patron ajoute aussi : numéro suivant', async () => {
    const [o] = await ins(U.patronA);
    expect(o.number).toBe(2);
  });
  it('tous les livreurs du restaurant voient toutes les adresses (partagées)', async () => {
    expect((await as(U.livreurA2, 'select id from public.orders')).length).toBe(2);
    expect((await as(U.patronA, 'select id from public.orders')).length).toBe(2);
  });
  it("un autre restaurant ne voit rien et ne peut rien ajouter chez nous", async () => {
    expect((await as(U.livreurB1, 'select id from public.orders')).length).toBe(0);
    expect((await as(U.patronB, 'select id from public.orders')).length).toBe(0);
    expect(await denied(U.livreurB1, `insert into public.orders (restaurant_id, address) values ('${R.A}', 'pirate')`)).toBe(true);
    expect(await denied(U.livreurB1, `update public.orders set note = 'x'`)).toBe(true);
    await expect(as(null, 'select * from public.orders')).rejects.toThrow();
  });
  it("personne ne peut supprimer une adresse (même l'admin)", async () => {
    for (const who of [U.livreurA1, U.patronA, U.admin]) {
      expect(await denied(who, `delete from public.orders`)).toBe(true);
    }
    expect((await db.query('select id from public.orders')).rows.length).toBe(2);
  });
  it('un compte désactivé ne voit plus les adresses', async () => {
    await db.query(`update public.profiles set active = false where id = $1`, [U.livreurA2]);
    expect((await as(U.livreurA2, 'select id from public.orders')).length).toBe(0);
    expect(await denied(U.livreurA2, `insert into public.orders (restaurant_id, address) values ('${R.A}', 'test')`)).toBe(true);
    await db.query(`update public.profiles set active = true where id = $1`, [U.livreurA2]);
  });
});

describe('Adresses : statuts', () => {
  let o: Order;
  beforeAll(async () => {
    [o] = await ins(U.patronA);
  });
  it('Nouvelle → En cours : le livreur devient le livreur de l’adresse', async () => {
    const [r] = await setStatus(U.livreurA1, o.id, 'en_cours');
    expect(r.status).toBe('en_cours');
    expect(r.driver_id).toBe(U.livreurA1);
    expect(r.started_at).not.toBeNull();
  });
  it("un autre livreur ne peut ni la terminer, ni se l'approprier", async () => {
    await expect(setStatus(U.livreurA2, o.id, 'livree')).rejects.toThrow(/autre livreur/);
    await expect(setStatus(U.livreurA2, o.id, 'nouvelle')).rejects.toThrow(/autre livreur/);
    const [r] = await as<Order>(U.livreurA2, `update public.orders set driver_id = $2 where id = $1 returning *`, [o.id, U.livreurA2]);
    expect(r.driver_id).toBe(U.livreurA1); // ignoré
  });
  it('En cours → Livrée par le bon livreur : heure de livraison enregistrée', async () => {
    const [r] = await setStatus(U.livreurA1, o.id, 'livree');
    expect(r.status).toBe('livree');
    expect(r.delivered_at).not.toBeNull();
    expect(r.driver_id).toBe(U.livreurA1);
  });
  it("un livreur ne peut ni annuler ni réactiver", async () => {
    await expect(setStatus(U.livreurA1, o.id, 'annulee')).rejects.toThrow(/patron/);
    const [n] = await ins(U.patronA);
    await setStatus(U.patronA, n.id, 'annulee');
    await expect(setStatus(U.livreurA1, n.id, 'nouvelle')).rejects.toThrow(/patron/);
  });
  it('le patron annule puis réactive : tout est remis à zéro', async () => {
    const [c] = await setStatus(U.patronA, o.id, 'annulee');
    expect(c.cancelled_at).not.toBeNull();
    const [r] = await setStatus(U.patronA, o.id, 'nouvelle');
    expect(r).toMatchObject({ status: 'nouvelle', driver_id: null, started_at: null, delivered_at: null, cancelled_at: null });
  });
  it('le patron peut choisir un livreur de son restaurant, pas un autre', async () => {
    const [r] = await as<Order>(U.patronA, `update public.orders set status = 'en_cours', driver_id = $2 where id = $1 returning *`, [o.id, U.livreurA2]);
    expect(r.driver_id).toBe(U.livreurA2);
    await expect(as(U.patronA, `update public.orders set driver_id = $2 where id = $1`, [o.id, U.livreurB1])).rejects.toThrow(/invalide/);
    await expect(as(U.patronA, `update public.orders set driver_id = $2 where id = $1`, [o.id, U.patronA])).rejects.toThrow(/invalide/);
    await expect(as(U.patronA, `update public.orders set status = 'livree', driver_id = null where id = $1`, [o.id])).rejects.toThrow(/livreur/);
  });
  it("le numéro, le jour et le restaurant ne changent jamais", async () => {
    const [r] = await as<Order & { restaurant_id: string }>(U.patronA, `update public.orders set number = 99, work_date = '2000-01-01', restaurant_id = $2 where id = $1 returning *`, [o.id, R.B]);
    expect(r.number).toBe(o.number);
    expect(r.restaurant_id).toBe(R.A);
  });
});

describe('Adresses : corrections du texte', () => {
  it("un livreur ne peut pas modifier une adresse ajoutée par le patron", async () => {
    const [o] = await ins(U.patronA);
    await expect(as(U.livreurA1, `update public.orders set address = 'ailleurs' where id = $1`, [o.id])).rejects.toThrow(/patron/);
  });
  it('il peut corriger la sienne tant qu’elle est « Nouvelle », plus après', async () => {
    const [o] = await ins(U.livreurA1);
    const [r] = await as<Order>(U.livreurA1, `update public.orders set address = '14 rue des Lilas' where id = $1 returning *`, [o.id]);
    expect(r.address).toBe('14 rue des Lilas');
    await setStatus(U.livreurA1, o.id, 'en_cours');
    await expect(as(U.livreurA1, `update public.orders set address = 'autre' where id = $1`, [o.id])).rejects.toThrow(/patron/);
  });
});

describe('Équipe (my_team)', () => {
  it('un livreur voit le nom et le numéro de ses collègues, sans taux horaire', async () => {
    const rows = await as<{ id: string }>(U.livreurA1, 'select * from public.my_team()');
    expect(ids(rows)).toEqual([U.livreurA1, U.livreurA2].sort());
    expect(Object.keys(rows[0]).sort()).toEqual(['driver_number', 'full_name', 'id']);
    expect(ids(await as<{ id: string }>(U.livreurB1, 'select * from public.my_team()'))).toEqual([U.livreurB1]);
    await expect(as(null, 'select * from public.my_team()')).rejects.toThrow();
  });
});

describe('Contraintes de données', () => {
  it('refuse un livreur sans restaurant et un identifiant invalide', async () => {
    await expect(db.query(`insert into auth.users (id) values ('20000000-0000-0000-0000-000000000001')`)).resolves.toBeTruthy();
    await expect(
      db.query(`insert into public.profiles (id, role, login, full_name) values ('20000000-0000-0000-0000-000000000001', 'livreur', 'sans-resto', 'X')`),
    ).rejects.toThrow();
    await expect(
      db.query(`insert into public.profiles (id, role, restaurant_id, login, full_name) values ('20000000-0000-0000-0000-000000000001', 'livreur', '${R.A}', 'Avec Espace', 'X')`),
    ).rejects.toThrow();
  });
  it('refuse deux livreurs avec le même numéro dans un restaurant', async () => {
    await db.query(`insert into auth.users (id) values ('20000000-0000-0000-0000-000000000002')`);
    await expect(
      db.query(`insert into public.profiles (id, role, restaurant_id, login, full_name, driver_number) values ('20000000-0000-0000-0000-000000000002', 'livreur', '${R.A}', 'doublon', 'X', '1')`),
    ).rejects.toThrow();
  });
});
