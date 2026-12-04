// Makes a new unique id such as "BK-lq3k9a1x7f2ab".
//   newId("BK")  // for a booking
let counter = 0;

export function newId(prefix) {
  const time = Date.now().toString(36);
  const count = (counter % 1296).toString(36);
  const random = Math.random().toString(36).slice(2, 7);
  counter = counter + 1;
  return prefix + "-" + time + count + random;
}
