from actions.SQL.executor import SQLExecutor

class SQLActionRegistry:
    @staticmethod
    def execute_action(node_data: dict):
        return SQLExecutor.execute(node_data)
