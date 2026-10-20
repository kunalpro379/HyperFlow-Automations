from managed_deepagents import define_deep_agent

agent = define_deep_agent(
    name="my-managed-agent",
    model="google_genai:gemini-3.6-flash",
    instructions="instructions.md"
)
