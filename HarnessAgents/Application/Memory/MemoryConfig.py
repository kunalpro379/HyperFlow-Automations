from __future__ import annotations

from dataclasses import dataclass, field

from Application.Memory.Embedding.Embedder import HashingEmbedder
from Application.Memory.Embedding.TransformerEmbedder import TransformerEmbedder
from Application.Memory.Retrieval.Hybrid import HybridWeights


@dataclass
class MemoryConfig:
    embedder: str = "hashing"
    embedder_dim: int = 512
    transformer_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    transformer_device: str = "cpu"
    hybrid: HybridWeights = field(default_factory=HybridWeights)
    writer_threshold: float = 0.5
    writer_min_novelty: float = 0.1
    writer_min_confidence: float = 0.5
    use_writer: bool = True
    supersede: bool = True
    consolidate_min_support: int = 2
    scope_gate: bool = True

    def make_embedder(self):
        if self.embedder == "transformer":
            return TransformerEmbedder(self.transformer_model, self.transformer_device)
        return HashingEmbedder(self.embedder_dim)
