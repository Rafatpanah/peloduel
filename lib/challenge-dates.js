function dateStore(userId, mode, operate) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("PeloDuel_" + userId);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("dateRange", { keyPath: "key" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction("dateRange", mode);
        const request = operate(tx.objectStore("dateRange"));
        tx.oncomplete = () => {
          db.close();
          resolve(request.result);
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error);
        };
      } catch (error) {
        db.close();
        reject(error);
      }
    };
  });
}

export const readDates = (userId) =>
  dateStore(userId, "readonly", (store) => store.get(1));
export const saveDates = (userId, start, end) =>
  dateStore(userId, "readwrite", (store) => store.put({ key: 1, start, end }));

export function dateInput(seconds) {
  const date = new Date(seconds * 1000);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
