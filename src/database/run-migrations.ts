import AppDataSource from './data-source';

AppDataSource.initialize()
  .then(async (ds) => {
    await ds.runMigrations();
    console.log('All migrations executed successfully');
    await ds.destroy();
  })
  .catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
