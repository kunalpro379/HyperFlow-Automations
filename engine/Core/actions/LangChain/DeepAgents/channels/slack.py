from managed_deepagents import channels

channel = channels.slack(
    name="Support Agent",
    description="Answers customer questions about orders and returns"
)
