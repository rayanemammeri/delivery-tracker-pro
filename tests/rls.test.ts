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
