const businessName = "Brickell Dental Care";
const lead = { phone: "+1 (786) 871-3310" };
const getHash = (str) => {
  let h = 0;
  for(let i = 0; i < str.length; i++) {
    h = Math.imul(31, h) + str.charCodeAt(i) | 0;
  }
  return Math.abs(h);
};
const hash = getHash(businessName + (lead.phone || ""));
console.log(hash);
console.log(hash % 5);
