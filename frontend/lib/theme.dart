import 'package:flutter/material.dart';

const kPrimary = Color(0xFF5B34F2);
const kDark = Color(0xFF3B1F9A);
const kBg = Color(0xFFF7F8FC);
const kBorder = Color(0xFFE4E6EF);
const kMuted = Color(0xFF6B6F85);
const kOk = Color(0xFF0A8A45);
const kBad = Color(0xFFD1180B);

ThemeData appTheme() => ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(seedColor: kPrimary, primary: kPrimary),
      scaffoldBackgroundColor: kBg,
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        titleTextStyle: TextStyle(color: Color(0xFF1C1D2B), fontSize: 18, fontWeight: FontWeight.w700),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: kPrimary,
          minimumSize: const Size.fromHeight(48),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        ),
      ),
    );

BoxDecoration cardBox({Color? color, Color? border}) => BoxDecoration(
      color: color ?? Colors.white,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: border ?? kBorder),
    );
