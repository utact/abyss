#!/bin/sh
set -eu
cd "$(dirname "$0")"
obj=$(mktemp)
trap 'rm -f "$obj"' EXIT
clang++ --target=wasm32 -O3 -ffreestanding -c src/current.cpp -o "$obj"
rustc --edition 2021 --target wasm32-unknown-unknown --crate-type cdylib -O -C panic=abort -C strip=symbols -C link-arg="$obj" -C link-arg=--export=current -C link-arg=--export=seabed -C link-arg=--export=flock src/dive.rs -o web/dive.wasm
chmod 644 web/dive.wasm
