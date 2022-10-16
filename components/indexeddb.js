const setDB = () => {
  const indexedDB =
    window.indexedDB ||
    window.mozIndexedDB ||
    window.webkitIndexedDB ||
    window.msIndexedDB ||
    window.shimIndexedDB;

  if (!indexedDB) {
    console.log("IndexedDB could not be found in this browser.");
  }

  return indexedDB;
};

const setUpgradeNeeded = ({ request, deleteExistingStores = false }) => {
  const db = request.result;
  const dbVersion = request.newVersion;

  let stores = {};

  const dbStores = [
    { name: "dateRange", columns: { keyPath: "key" } },
    { name: "following", columns: { keyPath: "user_id" } },
    { name: "workoutList", columns: { keyPath: "workout_id" } },
  ];

  dbStores.map((dbStore) => {
    if (!db.objectStoreNames.contains(dbStore.name)) {
      stores[dbStore.name] = db.createObjectStore(
        dbStore.name,
        dbStore.columns
      );
    } else if (deleteExistingStores) {
      db.deleteObjectStore(dbStore.name);
      stores[dbStore.name] = db.createObjectStore(
        dbStore.name,
        dbStore.columns
      );
    }
  });

  return { stores, dbVersion };
};

const openExistingDB = ({ user_id }) => {
  let dbVersion = 1;

  const indexedDB = setDB();

  const request = indexedDB.open(`PeloDuel_${user_id}`);

  request.onerror = function (event) {
    console.error("An error occurred with IndexedDB");
    console.error(event);
  };

  request.onupgradeneeded = function () {
    {stores,dbVersion} = setUpgradeNeeded({ request, deleteExistingStores: false });
  };

  request.onsuccess = function () {
    const db = request.result;
    const transaction = db.transaction("following", "readwrite");
    const store_following = transaction.objectStore("following");

    data.data.map((user, user_index) =>
      store_following.put({
        user_id: user.id,
        selected: true,
      })
    );

    transaction.oncomplete = function () {
      db.close();
    };
  };
};

export { setDB, setUpgradeNeeded };
