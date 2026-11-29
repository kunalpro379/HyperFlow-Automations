import urllib.request
import os

url1 = 'https://www.agentic-patterns.com/patterns.json'
url2 = 'https://www.agentic-patterns.com/llms-full.txt'

urllib.request.urlretrieve(url1, 'patterns.json')
urllib.request.urlretrieve(url2, 'llms-full.txt')

print('patterns.json:', os.path.getsize('patterns.json'), 'bytes')
print('llms-full.txt:', os.path.getsize('llms-full.txt'), 'bytes')
#now scrape all the data fro https://ai-agents-patterns.org/en/  into  Documentation\Patterns\Pattern3 folder   scrapese the data from https://www.agentic-patterns.com/ into folder Documentation\Patterns\Pattern2\ folder