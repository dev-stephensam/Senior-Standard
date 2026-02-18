module.exports = function(grunt) {

    grunt.initConfig({
  
      // Compile SCSS (wwwroot/css/default)
      sass: {
        options: {
          implementation: require('sass'),
          sourceMap: true,
          quietDeps: true,
          silenceDeprecations: ['import', 'if-function', 'global-builtin', 'color-functions']
        },
        dist: {
          files: {
            'wwwroot/css/default/dist/style.css': 'wwwroot/css/default/src/site.scss'
          }
        }
      },

      // Copy Bootstrap JS (bundle includes Popper for dropdowns, tooltips, etc.)
      copy: {
        bootstrap: {
          src: 'node_modules/bootstrap/dist/js/bootstrap.bundle.min.js',
          dest: 'wwwroot/js/default/dist/bootstrap.bundle.min.js'
        }
      },

      // Minify JS (wwwroot/js/default)
      uglify: {
        dist: {
          files: {
            'wwwroot/js/default/dist/app.min.js': [
              'wwwroot/js/default/src/forms/*.js',
              'wwwroot/js/default/src/snippets/*.js'
            ]
          }
        }
      },

      // Watch for changes
      watch: {
        css: {
          files: ['wwwroot/css/default/src/**/*.scss'],
          tasks: ['sass']
        },
        js: {
          files: [
            'wwwroot/js/default/src/forms/**/*.js',
            'wwwroot/js/default/src/snippets/**/*.js'
          ],
          tasks: ['uglify']
        }
      }
  
    });
  
    grunt.loadNpmTasks('grunt-sass');
    grunt.loadNpmTasks('grunt-contrib-copy');
    grunt.loadNpmTasks('grunt-contrib-watch');
    grunt.loadNpmTasks('grunt-contrib-uglify');

    grunt.registerTask('default', ['sass', 'copy', 'uglify', 'watch']);
  };
  