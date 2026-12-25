# Replaces exact pieces of text in a file. Usage: patch.py FILE < pairs, where pairs are separated by lines of ===== and ----->
# Nothing after the arrow deletes the piece. The file is only written when every piece was found exactly once.
import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
for pair in sys.stdin.buffer.read().decode('utf8').replace('\r', '').split('\n=====\n'):
    a, _, b = (pair + '\n').partition('\n----->\n'); a, b = a.strip('\n'), b.strip('\n')
    assert s.count(a) == 1, (s.count(a), a[:140])
    s = s.replace(a, b)
open(p, 'w', encoding='utf8', newline='\n').write(s); print('ok', p)
