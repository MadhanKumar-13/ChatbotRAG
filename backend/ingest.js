import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const pdf = require("pdf-parse");

// Get the current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// File paths
const PDF_PATH = path.join(
  __dirname,
  "docs",
  "college-guidelines.pdf"
);

const OUTPUT_PATH = path.join(
  __dirname,
  "data",
  "chunks.json"
);

// Ollama configuration
const OLLAMA_URL = "http://localhost:11434";

const EMBED_MODEL = "nomic-embed-text";

// Chunk configuration
const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 150;


// ----------------------------------
// STEP 1: EXTRACT TEXT FROM PDF
// ----------------------------------

async function extractPdfText() {

  console.log("Reading college PDF...");

  const pdfBuffer = await fs.readFile(PDF_PATH);

  const parsedPdf = await pdf(pdfBuffer);

  return parsedPdf.text; //parsedPdf also include many fields like text,numpages,metadata,info(creation date,author,title)
}


// ----------------------------------
// STEP 2: SPLIT TEXT INTO CHUNKS
// ----------------------------------

function splitIntoChunks(text) {

  const cleanText = text.replace(/\s+/g, " ").trim();

  const chunks = [];

  let start = 0;

  while (start < cleanText.length) {

    const end = Math.min(
      start + CHUNK_SIZE,
      cleanText.length
    );

    const chunkText = cleanText
      .slice(start, end)
      .trim();

    if (chunkText.length > 40) {

      chunks.push({
        id: chunks.length + 1,
        text: chunkText
      });

    }

    if (end === cleanText.length) {
      break;
    }

    start = end - CHUNK_OVERLAP;

  }

  return chunks;
}


// ----------------------------------
// STEP 3: GENERATE EMBEDDINGS
// ----------------------------------

async function generateEmbeddings(chunks) {

  console.log("Generating embeddings...");

  const batchSize = 16;

  for (
    let i = 0;
    i < chunks.length;
    i += batchSize
  ) {

    const batch = chunks.slice(
      i,
      i + batchSize
    ); //slice creates only the copy of the outer array ,the inner objects still points to the same reference.And slice takes the end value as end-1 

    const response = await fetch(
      `${OLLAMA_URL}/api/embed`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({

          model: EMBED_MODEL,

          input: batch.map(
            chunk => `search_document: ${chunk.text}`
          )

        })
      }
    );

    if (!response.ok) {

      const errorText = await response.text();

      throw new Error(errorText);

    }

    const result = await response.json();

    // Attach embedding to each chunk

    batch.forEach((chunk, index) => {

      chunk.embedding =
        result.embeddings[index];

    });

    console.log(
      `Processed ${Math.min(
        i + batchSize,
        chunks.length
      )} / ${chunks.length}`
    );

  }

  return chunks;
}


// ----------------------------------
// STEP 4: SAVE VECTORS
// ----------------------------------

async function saveChunks(chunks) {

  await fs.mkdir(
    path.dirname(OUTPUT_PATH),
    { recursive: true }
  );

  await fs.writeFile(
    OUTPUT_PATH,
    JSON.stringify(chunks, null, 2),
    "utf8"
  );

  console.log("Chunks saved successfully!");

}


// ----------------------------------
// MAIN INGESTION FUNCTION
// ----------------------------------

async function ingestPdf() {

  try {

    // 1. Extract PDF text

    const text = await extractPdfText();

    if (!text.trim()) {

      throw new Error(
        "No readable text found in PDF. OCR may be required."
      );

    }

    console.log("PDF text extracted!");


    // 2. Split text into chunks

    let chunks = splitIntoChunks(text);

    console.log(
      `Created ${chunks.length} chunks`
    );


    // 3. Generate embeddings

    chunks = await generateEmbeddings(chunks);


    // 4. Save embeddings

    await saveChunks(chunks);

    console.log("PDF ingestion completed!");

  }

  catch (error) {

    console.error(
      "Ingestion failed:",
      error.message
    );

    process.exit(1);

  }

}


// Execute ingestion

ingestPdf();