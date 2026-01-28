import express from "express";
import cors from "cors";


const app = express();
const PORT = process.env.PORT || 8080;


app.use(express.json());
app.use(cors({
  origin: [
    "https://ironhorserooftops.com",
    "https://www.ironhorserooftops.com"
  ]
}));

app.get("/", (req, res) => res.send("API is working"));

function estimateRoof({
  roofSqFt,
  roofSquares,
  material = "architectural",
  tearOff = true,
  stories = 1,
  pitch = "standard",
  complexity = "standard"
}) {
  const squares = roofSquares ?? (roofSqFt ? roofSqFt / 100 : null);
  if (!squares || squares <= 0) throw new Error("Provide roofSquares or roofSqFt.");

  const wasteFactor =
    complexity === "simple" ? 1.08 :
    complexity === "complex" ? 1.15 :
    1.10;

  const billableSquares = squares * wasteFactor;

  const basePerSqMap = {
    architectural: 425,
    impact: 525,
    premium: 625
  };
  const basePerSq = basePerSqMap[material] ?? basePerSqMap.architectural;

  const tearOffPerSq = tearOff ? 85 : 0;

  const pitchMult =
    pitch === "low" ? 0.95 :
    pitch === "steep" ? 1.15 :
    pitch === "very_steep" ? 1.28 :
    1.00;

  const storyMult =
    stories === 1 ? 1.00 :
    stories === 2 ? 1.10 :
    1.18;

  const complexityMult =
    complexity === "simple" ? 0.95 :
    complexity === "complex" ? 1.12 :
    1.00;

  const unit = (basePerSq + tearOffPerSq) * pitchMult * storyMult * complexityMult;
  const mid = billableSquares * unit;

  return {
    inputs: {
      squares,
      wasteFactor,
      billableSquares,
      material,
      tearOff,
      stories,
      pitch,
      complexity
    },
    pricing: {
      basePerSq,
      tearOffPerSq,
      pitchMult,
      storyMult,
      complexityMult,
      unitPerSq: unit
    },
    totals: {
      low: Math.round(mid * 0.90),
      mid: Math.round(mid),
      high: Math.round(mid * 1.12)
    }
  };
}

app.get("/estimate", (req, res) => res.json(estimateRoof({ roofSquares: 30 })));

app.post("/estimate", (req, res) => {
  try {
    res.json(estimateRoof(req.body || {}));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.listen(PORT, () => console.log(`Listening on ${PORT}`));
