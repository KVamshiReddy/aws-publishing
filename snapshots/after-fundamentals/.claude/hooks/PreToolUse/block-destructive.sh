#!/bin/bash
if [ "$TOOL_NAME" = "Bash" ]; then
  if echo "$TOOL_INPUT" | grep -qiE 'rm -rf|drop table|truncate|> /dev'; then
    echo "BLOCKED: Destructive command detected in Bash input." >&2
    exit 2
  fi
fi
exit 0
