#pragma once
bool InLabelRect(int x, int y, int tileIndex, int size, int width)
{
    int bx = tileIndex % width;
    int by = tileIndex / width;

    int left = bx - size + 1;
    int right = bx;
    int top = by - size + 1;
    int bottom = by;

    return (x >= left && x <= right &&
        y >= top && y <= bottom);
}