#!/bin/bash
B=/opt/blender_dl/blender-5.2.5-linux-x64/blender
cd "$(dirname "$0")/.."
export STEP=1
$B -b -P scripts/scene.py -- action 0 269 0.6667 28 ../RENDERS/action > ../RENDERS/action.log 2>&1
(cd scripts && python3 screen_tex.py > ../../RENDERS/screen.log 2>&1)
$B -b -P scripts/scene.py -- hero 0 179 0.6667 28 ../RENDERS/hero > ../RENDERS/hero.log 2>&1
echo DONE > ../RENDERS/DONE
