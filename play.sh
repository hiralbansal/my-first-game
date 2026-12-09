#!/bin/bash
cd "$(dirname "$0")"
export PATH="$PWD/.runtime/node/bin:$PATH"
echo "Starting Panda Forest Run 3D at http://localhost:3000 ..."
(sleep 2 && open "http://localhost:3000") &
npm run start
