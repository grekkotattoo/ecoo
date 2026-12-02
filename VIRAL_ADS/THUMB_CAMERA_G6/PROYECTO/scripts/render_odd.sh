#!/bin/bash
# Renderiza los fotogramas impares para tener 30 fps reales (sin interpolación)
B=/opt/blender_dl/blender-5.2.5-linux-x64/blender
cd "$(dirname "$0")/.."
export STEP=2
$B -b -P scripts/scene.py -- action 1 269 0.6667 28 ../RENDERS/action > ../RENDERS/action_odd.log 2>&1
$B -b -P scripts/scene.py -- hero 1 179 0.6667 28 ../RENDERS/hero > ../RENDERS/hero_odd.log 2>&1
echo DONE > ../RENDERS/DONE_ODD
