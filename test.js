const combined = "Brickell Dental Care Dental Clinic & Orthodontics".toLowerCase();
console.log(combined);
const hasPlumbing = /\b(plumb|drain|sewer|water heater|pipe|rooter|leak|faucet|toilet|repip)\b/i.test(combined);
const hasHVAC = /\b(hvac|air condition|heating|cooling|furnace|heat pump|duct|acrepair|ac repair|climat)\b/i.test(combined);
console.log("hasHVAC:", hasHVAC);
console.log("hasPlumbing:", hasPlumbing);
if (/\b(dent|odonto|ortho|teeth|tooth|implant|smile|invisalign|aparelho|clareamento)\b/i.test(combined)) console.log("is dental");
