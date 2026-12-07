"""Offline tests: URL parsing, ADF conversion and Figma screen extraction. Run: python -m unittest discover -s tests -t ."""

import unittest
from unittest import mock

from jira_figma_agent.figma_client import (
    FigmaClient, fetch_figma_screens, parse_figma_url, summarize_screen,
)
from jira_figma_agent.jira_client import adf_to_text, parse_jira_ref


class JiraRefTests(unittest.TestCase):
    def test_browse_url(self):
        ref = parse_jira_ref("https://acme.atlassian.net/browse/PROJ-123")
        self.assertEqual((ref.base_url, ref.key), ("https://acme.atlassian.net", "PROJ-123"))

    def test_board_url_with_selected_issue(self):
        ref = parse_jira_ref("https://acme.atlassian.net/jira/software/projects/PROJ/boards/1?selectedIssue=PROJ-9")
        self.assertEqual(ref.key, "PROJ-9")

    def test_bare_key(self):
        ref = parse_jira_ref("ADXP-4903")
        self.assertIsNone(ref.base_url)
        self.assertEqual(ref.key, "ADXP-4903")

    def test_rejects_garbage(self):
        with self.assertRaises(ValueError):
            parse_jira_ref("not a ticket")


class FigmaUrlTests(unittest.TestCase):
    def test_design_url_with_node(self):
        ref = parse_figma_url("https://www.figma.com/design/AbC123/Checkout?node-id=1-2&t=x")
        self.assertEqual(ref.file_key, "AbC123")
        self.assertEqual(ref.node_ids, ["1:2"])

    def test_file_url_without_node(self):
        ref = parse_figma_url("https://www.figma.com/file/XyZ/Old-style")
        self.assertEqual((ref.file_key, ref.node_ids), ("XyZ", []))

    def test_multiple_nodes(self):
        ref = parse_figma_url("https://figma.com/design/K/n?node-id=1-2,3-4")
        self.assertEqual(ref.node_ids, ["1:2", "3:4"])

    def test_rejects_other_hosts(self):
        with self.assertRaises(ValueError):
            parse_figma_url("https://example.com/design/K/n")


class AdfTests(unittest.TestCase):
    def test_paragraphs_lists_and_links(self):
        doc = {"type": "doc", "content": [
            {"type": "heading", "attrs": {"level": 3}, "content": [{"type": "text", "text": "AC"}]},
            {"type": "bulletList", "content": [
                {"type": "listItem", "content": [{"type": "paragraph", "content": [
                    {"type": "text", "text": "Pay button disabled when empty"}]}]},
                {"type": "listItem", "content": [{"type": "paragraph", "content": [
                    {"type": "text", "text": "See design", "marks": [
                        {"type": "link", "attrs": {"href": "https://www.figma.com/design/K/n"}}]}]}]},
            ]},
        ]}
        text = adf_to_text(doc)
        self.assertIn("### AC", text)
        self.assertIn("- Pay button disabled when empty", text)
        self.assertIn("- See design (https://www.figma.com/design/K/n)", text)

    def test_none_and_plain_string(self):
        self.assertEqual(adf_to_text(None), "")
        self.assertEqual(adf_to_text("plain"), "plain")


def _text(name, chars, visible=True):
    return {"id": name, "name": name, "type": "TEXT", "characters": chars, "visible": visible}


class ScreenTests(unittest.TestCase):
    def test_summarize_collects_visible_text_and_skips_hidden(self):
        frame = {"id": "1:2", "name": "Checkout / Empty", "type": "FRAME", "children": [
            _text("t1", "Your cart is empty"),
            _text("t2", "Hidden copy", visible=False),
            {"id": "i1", "name": "Button/Primary", "type": "INSTANCE", "children": [_text("t3", "Pay now")]},
            _text("t4", "Your cart is empty"),  # exact repeat is dropped
        ]}
        screen = summarize_screen(frame)
        self.assertEqual(screen["texts"], ["Your cart is empty", "Pay now"])
        self.assertEqual(screen["components"], ["Button/Primary"])

    def test_page_link_expands_to_its_frames(self):
        page = {"id": "0:1", "name": "Page", "type": "CANVAS", "children": [
            {"id": "1:1", "name": "Login", "type": "FRAME", "children": [_text("a", "Log in")]},
            {"id": "1:2", "name": "Notes", "type": "STICKY", "children": []},
            {"id": "1:3", "name": "Error", "type": "FRAME", "children": [_text("b", "Try again")]},
        ]}
        client = mock.Mock(spec=FigmaClient)
        client.get_file_meta.return_value = {"name": "Design"}
        client.get_nodes.return_value = {"0:1": page}
        result = fetch_figma_screens(client, parse_figma_url("https://figma.com/design/K/n?node-id=0-1"))
        self.assertEqual([s["name"] for s in result["screens"]], ["Login", "Error"])
        self.assertEqual(result["screen_count"], 2)

    def test_missing_node_is_reported_not_raised(self):
        client = mock.Mock(spec=FigmaClient)
        client.get_file_meta.return_value = {"name": "Design"}
        client.get_nodes.return_value = {}
        result = fetch_figma_screens(client, parse_figma_url("https://figma.com/design/K/n?node-id=9-9"))
        self.assertEqual(result["screens"], [])
        self.assertTrue(result["fetch_failures"])

    def test_prototype_destinations_resolve_to_names(self):
        client = mock.Mock(spec=FigmaClient)
        client.get_file_meta.return_value = {"name": "Design"}
        a = {"id": "1:1", "name": "Cart", "type": "FRAME", "children": [], "reactions": [
            {"action": {"type": "NODE", "destinationId": "1:2"}}]}
        b = {"id": "1:2", "name": "Payment", "type": "FRAME", "children": []}
        client.get_nodes.return_value = {"1:1": a, "1:2": b}
        result = fetch_figma_screens(client, parse_figma_url("https://figma.com/design/K/n?node-id=1-1,1-2"))
        self.assertEqual(result["screens"][0]["navigates_to"], ["Payment"])


class BundleTests(unittest.TestCase):
    def test_figma_only_bundle_has_no_story_files(self):
        import os, tempfile
        from jira_figma_agent.bundle import write_bundle
        with tempfile.TemporaryDirectory() as tmp:
            paths = write_bundle(tmp, None, [{"source_url": "https://figma.com/design/K/n",
                                              "file_key": "K", "file_name": "D", "screen_count": 0,
                                              "screens": [], "fetch_failures": ["x"]}])
            self.assertNotIn("story_md", paths)
            self.assertTrue(os.path.exists(os.path.join(tmp, "figma.md")))
            self.assertFalse(os.path.exists(os.path.join(tmp, "story.md")))


if __name__ == "__main__":
    unittest.main()
