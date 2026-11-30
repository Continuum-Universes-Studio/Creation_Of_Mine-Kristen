#!/usr/bin/env bash

set -e

# Determine the project root directory.
ROOT_DIR="$(dirname "$(realpath "$0")")"
FRONTEND_DIR="$ROOT_DIR/frontend"
ADMIN_URL="http://127.0.0.1:5173/admin"

# Create the public assets symbolic link if missing.
mkdir -p "$FRONTEND_DIR/public"

if [[ ! -e "$FRONTEND_DIR/public/assets" && ! -L "$FRONTEND_DIR/public/assets" ]]; then
    ln -s "$ROOT_DIR/assets" "$FRONTEND_DIR/public/assets"
fi

# Navigate to the frontend directory.
cd "$FRONTEND_DIR"

# Install dependencies if missing.
if [[ ! -d node_modules ]]; then
    echo "Installing the React app first..."
    npm22 install
fi

# Check whether the development server is already running.
if ss -H -ltn 'sport = :5173' | grep -q .; then
    echo "The story desk is at $ADMIN_URL"
    echo "Port 5173 is already in use. You can close this terminal."
    exit 0
fi

# Start the development server.
echo "Leave this terminal open."
echo "The story desk is at $ADMIN_URL"

npm22 run dev -- --host 127.0.0.1 --port 5173
