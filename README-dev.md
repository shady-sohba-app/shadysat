# SHADY SAT dev setup
    npm install
    node db/dev-pg.mjs      # starts local PostgreSQL on :5433 (leave running)
    node db/migrate.mjs     # applies db/migrations/*.sql, safe to re-run
    node db/verify.mjs      # checks tables and constraints
