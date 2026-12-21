import 'package:flutter/material.dart';

import 'screens/login_screen.dart';
import 'theme.dart';

void main() => runApp(const ToeicApp());

class ToeicApp extends StatelessWidget {
  const ToeicApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'TOEIC Exam',
        debugShowCheckedModeBanner: false,
        theme: appTheme(),
        home: const LoginScreen(),
      );
}
