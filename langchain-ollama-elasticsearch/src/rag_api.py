from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing_extensions import List, TypedDict
from pathlib import Path
from dotenv import load_dotenv
import os
import shutil

from langchain_elasticsearch import ElasticsearchStore
from langchain_ollama import OllamaEmbeddings, ChatOllama
from langchain_core.prompts import PromptTemplate
from langgraph.graph import START, StateGraph
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

# ----------------------------
# Load environment variables
# ----------------------------
base_path = Path(__file__).parent.resolve()
dotenv_path = Path(base_path / "../elastic-start-local/.env")
load_dotenv(dotenv_path=dotenv_path)

# ----------------------------
# FastAPI app & CORS setup
# ----------------------------
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------------------
# Models & State
# ----------------------------
class QuestionRequest(BaseModel):
    question: str

class State(TypedDict):
    question: str
    context: List
    answer: str

# ----------------------------
# Upload endpoint
# ----------------------------
@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    temp_path = f"temp_{file.filename}"

    # Save uploaded file to disk
    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Load and split PDF
    loader = PyPDFLoader(temp_path)
    docs = loader.load()
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=100)
    chunks = text_splitter.split_documents(docs)

    # Setup Elasticsearch vector store
    index_name = "rag-langchain"
    embeddings = OllamaEmbeddings(model="llama3.2:3b")
    vector_db = ElasticsearchStore(
        es_url=os.getenv("ES_LOCAL_URL"),
        es_user=os.getenv("ES_LOCAL_USERNAME"),
        es_password=os.getenv("ES_LOCAL_PASSWORD"),
        embedding=embeddings,
        index_name=index_name
    )

    # Delete old index (optional)
    if vector_db.client.indices.exists(index=index_name).body:
        vector_db.client.indices.delete(index=index_name)

    # Store documents
    vector_db.from_documents(
        documents=chunks,
        embedding=embeddings,
        es_connection=vector_db.client,
        index_name=index_name
    )

    # Remove temp file
    os.remove(temp_path)

    return {"message": f"Uploaded and indexed {len(chunks)} chunks from {file.filename}"}

# ----------------------------
# RAG pipeline setup
# ----------------------------
def get_rag_pipeline():
    index_name = "rag-langchain"
    embeddings = OllamaEmbeddings(model="llama3.2:3b")
    vector_db = ElasticsearchStore(
        es_url=os.getenv("ES_LOCAL_URL"),
        es_user=os.getenv("ES_LOCAL_USERNAME"),
        es_password=os.getenv("ES_LOCAL_PASSWORD"),
        embedding=embeddings,
        index_name=index_name
    )

    llm = ChatOllama(model="llama3.2:3b", temperature=0.0000000001)
    prompt_template = PromptTemplate.from_template(
        template="Given the following context: {context}, answer to the following question: {question}. Write only three sentences."
    )

    def retrieve(state: State):
        retrieved_docs = vector_db.similarity_search(state["question"], k=8)
        return {"context": retrieved_docs}

    def generate(state: State):
        docs_content = "\n\n".join(doc.page_content for doc in state["context"])
        prompt = prompt_template.format(question=state["question"], context=docs_content)
        response = llm.invoke(prompt)
        return {"answer": response.content}

    graph_builder = StateGraph(State).add_sequence([retrieve, generate])
    graph_builder.add_edge(START, "retrieve")
    graph = graph_builder.compile()

    return graph

rag_graph = get_rag_pipeline()

# ----------------------------
# Ask endpoint
# ----------------------------
@app.post("/ask")
async def ask_question(req: QuestionRequest):
    response = rag_graph.invoke({"question": req.question})
    return {"answer": response["answer"]}
