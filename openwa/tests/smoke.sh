#!/bin/bash
# Runs against a started add-on (loopback inside its network namespace) and checks the security-relevant behaviour.
# Usage: smoke.sh <allow_send true|false>
set -euo pipefail
B=http://127.0.0.1:8099
C=(curl -sS --noproxy '*' -m 60)
# The Supervisor adds these headers for the signed-in user.
ADMIN=(-H 'X-Remote-User-Id: 1' -H 'X-Remote-User-Name: alex' -H 'X-Remote-User-Groups: system-admin')
for _ in $(seq 1 120); do "${C[@]}" "${ADMIN[@]}" $B/status 2>/dev/null | grep -q '"ready":true' && break; sleep 1; done
"${C[@]}" "${ADMIN[@]}" $B/status | tee /tmp/status.json; echo
grep -q '"ready":true' /tmp/status.json
grep -q '"name":"default"' /tmp/status.json

rpc() { "${C[@]}" "${ADMIN[@]}" -X POST "$1" -H 'Content-Type: application/json' "${@:3}" -d "$2"; }
tools=$(rpc $B/mcp '{"jsonrpc":"2.0","id":1,"method":"tools/list"}')
for t in MessageSearch MessageList SessionGetChats; do grep -q "\"name\":\"$t\"" <<<"$tools" || { echo "tool $t missing"; exit 1; }; done
if [ "$1" = true ]; then grep -q '"name":"MessageSendText"' <<<"$tools"; elif grep -q '"name":"MessageSend' <<<"$tools"; then echo "send tools without allow_send"; exit 1; fi
echo "tools ok"

search=$(rpc $B/mcp '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"MessageSearch","arguments":{"q":"hello"}}}')
if grep -q '"isError":true' <<<"$search"; then echo "search failed: $search"; exit 1; fi
echo "search ok"
# Write tools other than sending are always refused, sending only when it is switched on.
rpc $B/mcp '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"GroupCreate","arguments":{}}}' | grep -q 'not allowed'
if [ "$1" = false ]; then
  rpc $B/mcp '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"MessageSendText","arguments":{}}}' | grep -q 'not allowed'
fi
echo "tool filter ok"

code() { "${C[@]}" -o /dev/null -w '%{http_code}' "$@"; }
[ "$(code "${ADMIN[@]}" -X POST $B/accounts/default/unlink)" = 403 ]          # no custom header
[ "$(code http://127.0.0.1:2785/api/sessions)" = 401 ]          # gateway needs a key
[ "$(code -X POST http://127.0.0.1:2785/mcp -H 'Content-Type: application/json' -d '{}')" = 401 ]
[ "$(code -X POST http://127.0.0.1:8097/default -d '{}')" = 403 ] # webhook needs the secret
[ "$(code -X POST http://127.0.0.1:8098/mcp -H 'Content-Type: application/json' -d '{}')" = 401 ]
[ "$(code -X POST http://127.0.0.1:8098/mcp -H "Authorization: Bearer $MCP_TOKEN" -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}')" = 200 ]
[ "$(code $B/)" = 200 ]
[ "$(code "${ADMIN[@]}" "$B/accounts/default/search?q=hello")" = 200 ]
[ "$(code "${ADMIN[@]}" "$B/accounts/default/messages?chat=491701234567@c.us")" = 200 ]
# Without a user, or without a right for the account, nothing is visible.
U=(-H 'X-Remote-User-Id: 2' -H 'X-Remote-User-Name: sam' -H 'X-Remote-User-Groups: system-users')
"${C[@]}" "${U[@]}" $B/status | grep -q '"accounts":\[\]'
for p in accounts/default/chats accounts/default/search?q=hello mcp; do
  [ "$(code "$B/$p")" = 403 ]
  [ "$(code "${U[@]}" "$B/$p")" = 403 ]
done
echo "access checks ok"
# A recording is converted by the real ffmpeg. Without a linked phone only the sending itself may fail.
if [ "$1" = true ]; then
  ffmpeg -loglevel error -y -f lavfi -i sine=duration=1 /tmp/voice.wav
  { printf '{"chat":"491701234567@c.us","file":{"name":"voice","type":"audio/wav","voice":true,"data":"'; base64 -w0 /tmp/voice.wav; printf '"}}'; } > /tmp/voice.json
  answer=$("${C[@]}" "${ADMIN[@]}" -X POST "$B/accounts/default/send" -H 'X-Requested-With: openwa-page' -H 'Content-Type: application/json' -d @/tmp/voice.json)
  grep -q 'send-audio' <<<"$answer" || { echo "voice conversion failed: $answer"; exit 1; }
  echo "voice conversion ok"
fi
