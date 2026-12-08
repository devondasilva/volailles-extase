import "server-only";
import postgres from "postgres";

// Un seul client par instance (réutilisé entre les requêtes et en dev).
// Les colonnes snake_case de la base deviennent camelCase dans le code.
const g = globalThis as unknown as { __sql?: postgres.Sql };

export const sql =
  g.__sql ??
  postgres(process.env.DATABASE_URL || process.env.POSTGRES_URL || "", {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: false, // compatible avec le pooler de Neon
    transform: postgres.camel,
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== "production") g.__sql = sql;
