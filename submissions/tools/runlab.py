#!/usr/bin/env python3
"""Extract ```bash blocks from a lab markdown and build a script that echoes + runs each block in one shell."""
import re, sys, textwrap
md, out = sys.argv[1], sys.argv[2]
skip = set(int(x) for x in sys.argv[3].split(',')) if len(sys.argv) > 3 and sys.argv[3] else set()
stop_at = int(sys.argv[4]) if len(sys.argv) > 4 else 10**9
blocks = re.findall(r'^[ \t]*```bash\n(.*?)^[ \t]*```', open(md).read(), re.S | re.M)
lines = ['#!/bin/bash']
for i, b in enumerate(blocks, 1):
    if i in skip or i > stop_at: continue
    b = textwrap.dedent(b)
    lines.append(f"printf '\\n#### block {i}\\n'")
    lines.append("cat <<'__BLK__' | sed 's/^/$ /'\n" + b + "__BLK__")
    lines.append(b)
    lines.append('echo "[exit $?]"')
open(out, 'w').write('\n'.join(lines) + '\n')
print(f"{len(blocks)} blocks")
