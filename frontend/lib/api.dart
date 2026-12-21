import 'dart:convert';

import 'package:http/http.dart' as http;

/// Emulator Android: 10.0.2.2 tro toi may host (backend chay o cong 8000).
const String kBaseUrl = 'http://10.0.2.2:8000/api/v1';

class ApiException implements Exception {
  final String message;
  ApiException(this.message);
  @override
  String toString() => message;
}

class ExamSummary {
  final int id;
  final String code, title;
  final int durationMinutes, totalQuestions;
  ExamSummary.fromJson(Map<String, dynamic> j)
      : id = j['id'],
        code = j['code'],
        title = j['title'],
        durationMinutes = j['duration_minutes'],
        totalQuestions = j['total_questions'];
}

class Option {
  final String label, content;
  Option(this.label, this.content);
}

class Question {
  final int id, number, part;
  final int? passageId;
  final String? content;
  final List<Option> options;
  Question.fromJson(Map<String, dynamic> j)
      : id = j['id'],
        number = j['number'],
        part = j['part'],
        passageId = j['passage_id'],
        content = j['content'],
        options = [for (final o in j['options']) Option(o['label'], o['content'])];
}

class ExamDetail {
  final int id, durationMinutes;
  final String title, code;
  final List<Question> questions;
  final Map<int, String> passages; // passage_id -> noi dung
  ExamDetail.fromJson(Map<String, dynamic> j)
      : id = j['id'],
        durationMinutes = j['duration_minutes'],
        title = j['title'],
        code = j['code'],
        questions = [for (final q in j['questions']) Question.fromJson(q)],
        passages = {for (final p in j['passages']) p['id'] as int: (p['content'] ?? '') as String};
}

class ReviewItem {
  final int questionId, number, part;
  final String? selected, hint;
  final String correctLabel;
  ReviewItem.fromJson(Map<String, dynamic> j)
      : questionId = j['question_id'],
        number = j['number'],
        part = j['part'],
        selected = j['selected'],
        correctLabel = j['correct_label'],
        hint = j['hint'];
  bool get isCorrect => selected == correctLabel;
}

class ExamResult {
  final int correct, wrong, skipped, total, score;
  final bool autoSubmitted;
  final String examTitle;
  final List<ReviewItem> review;
  ExamResult.fromJson(Map<String, dynamic> j)
      : correct = j['correct'],
        wrong = j['wrong'],
        skipped = j['skipped'],
        total = j['total'],
        score = j['score'],
        autoSubmitted = j['auto_submitted'],
        examTitle = j['exam_title'],
        review = [for (final r in j['review']) ReviewItem.fromJson(r)];
}

class Api {
  static Future<dynamic> _send(Future<http.Response> req) async {
    try {
      final r = await req.timeout(const Duration(seconds: 20));
      final body = r.body.isEmpty ? null : jsonDecode(utf8.decode(r.bodyBytes));
      if (r.statusCode >= 400) {
        final d = body is Map ? body['detail'] : null;
        throw ApiException(d is String ? d : 'Lỗi máy chủ (${r.statusCode})');
      }
      return body;
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException('Không kết nối được máy chủ. Kiểm tra backend ($kBaseUrl).');
    }
  }

  static const _json = {'Content-Type': 'application/json'};

  static Future<List<ExamSummary>> exams() async =>
      [for (final e in await _send(http.get(Uri.parse('$kBaseUrl/student/exams')))) ExamSummary.fromJson(e)];

  static Future<ExamDetail> exam(int id) async =>
      ExamDetail.fromJson(await _send(http.get(Uri.parse('$kBaseUrl/student/exams/$id'))));

  static Future<int> start(int examId, String studentCode) async {
    final j = await _send(http.post(Uri.parse('$kBaseUrl/student/exams/$examId/start'),
        headers: _json, body: jsonEncode({'student_code': studentCode})));
    return j['attempt_id'];
  }

  static Future<ExamResult> submit(int attemptId, Map<int, String> answers) async =>
      ExamResult.fromJson(await _send(http.post(Uri.parse('$kBaseUrl/student/attempts/$attemptId/submit'),
          headers: _json,
          body: jsonEncode({
            'answers': [for (final e in answers.entries) {'question_id': e.key, 'label': e.value}]
          }))));
}
