from .HuggingFaceModel import LocalHuggingFaceModel, ScriptedModel
from .Model import ModelProvider, ModelRegistry, with_retries
from .NemotronModel import NemotronModel
from .NvidiaModel import NvidiaModel
from .OpenAiCompatibleModel import OpenAiCompatibleModel

ModelRegistry.register("openai", OpenAiCompatibleModel)
ModelRegistry.register("openai-compat", OpenAiCompatibleModel)
ModelRegistry.register("nemotron", NemotronModel)
ModelRegistry.register("nvidia", NvidiaModel)
ModelRegistry.register("huggingface", LocalHuggingFaceModel)
ModelRegistry.register("hf", LocalHuggingFaceModel)
ModelRegistry.register("scripted", ScriptedModel)

__all__ = ["LocalHuggingFaceModel", "ModelProvider", "ModelRegistry",
           "NemotronModel", "NvidiaModel", "OpenAiCompatibleModel", "ScriptedModel",
           "with_retries"]
