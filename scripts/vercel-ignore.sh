#!/bin/bash
# Vercel "Ignored Build Step". Exit 0 = skip this deployment, exit 1 = build.
# The CMS tags upload/delete commits with [cms-upload]; those files are published by the
# next content save, so building for every single upload would only waste build minutes.
msg="$(git log -1 --pretty=%B 2>/dev/null)"
if [[ "$msg" == *"[cms-upload]"* ]]; then
  echo "Upload-only commit: skipping deployment."
  exit 0
fi
exit 1
