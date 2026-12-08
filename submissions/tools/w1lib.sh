source /home/claude/env.sh
W=/home/claude/work/groundops-week-01; E=/home/claude/evidence/week-01; mkdir -p $E
export NODE_PATH=/opt/node22/lib/node_modules
log(){ echo -e "\n### $*" | tee -a $EV; }
run(){ echo "\$ $*" | tee -a $EV; eval "$@" 2>&1 | tee -a $EV; echo "[exit ${PIPESTATUS[0]}]" | tee -a $EV; }
start_api(){ (cd $W/backend && eval "$1 nohup uv run uvicorn main:app --reload --host 127.0.0.1 --port 8000" > $E/api.log 2>&1 &); for i in $(seq 30); do curl -s -o /dev/null http://127.0.0.1:8000/health && break; sleep 0.5; done; }
stop_api(){ pkill -f "uvicorn main:app" ; sleep 1.5; cat $E/api.log >> $E/api-full.log; }
start_web(){ (cd $W/frontend && nohup npm run dev > $E/web.log 2>&1 &); for i in $(seq 30); do curl -s -o /dev/null http://127.0.0.1:5173 && break; sleep 0.5; done; }
stop_web(){ pkill -f "vite" ; sleep 1.5; }
browser(){ (cd /home/claude/tools && /opt/node22/bin/node browser_check.js $E $1) | tee -a $EV; }
