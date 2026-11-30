#!/usr/bin/env bash

set -e

# Navigate to the API directory relative to this script.
cd "$(dirname "$(realpath "$0")")/api"

# Install dependencies if they are missing.
if [[ ! -d node_modules ]]; then
    npm22 install
fi

# Initialize the application.
npm22 run setup

echo "Leave this terminal open."
echo "The API is at http://127.0.0.1:8181"

# Start the development server.
npm22 run dev
