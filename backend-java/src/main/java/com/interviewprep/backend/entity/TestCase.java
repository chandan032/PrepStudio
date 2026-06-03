package com.interviewprep.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "test_cases")
public class TestCase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long pk;

    @Column(name = "input_value", columnDefinition = "TEXT")
    private String input;

    @Column(name = "expected_value", columnDefinition = "TEXT")
    private String expected;

    public TestCase() {}

    public TestCase(String input, String expected) {
        this.input = input;
        this.expected = expected;
    }

    public Long getPk() { return pk; }
    public void setPk(Long pk) { this.pk = pk; }

    public String getInput() { return input; }
    public void setInput(String input) { this.input = input; }

    public String getExpected() { return expected; }
    public void setExpected(String expected) { this.expected = expected; }
}
