def example_middleware(state, next_step):
    print("Before step")
    result = next_step(state)
    print("After step")
    return result
