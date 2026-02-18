(function () {
    angular.module('River').requires.push('checklist-model');
    angular.module('River').requires.push('ngFileUpload');

    angular.module('River').controller('myDetailsCtrl', myDetailsCtrl);   

    myDetailsCtrl.$inject = ['$document', '$q', '$filter', '$window', '$scope', '$http', '$timeout', 'Upload'];

    function myDetailsCtrl($document, $q, $filter, $window, $scope, $http, $timeout, Upload) {
        var vm = this;
        vm.IsPageValid = isPageValid;
        vm.Working = null;
        vm.Save = updateDetails;
        vm.RemoveFile = removeFile;
        vm.UploadFile = uploadFile;
        vm.ClearFile = clearFile;
        vm.Details = {};
        vm.PostcodeError = false;
        vm.PostcodeValidation = postcodeValidation;
        vm.SetProfileImage = setProfileImage;
        vm.DeleteImage = deleteImage;
        vm.ShowControls = false;
        vm.DetailsCopy = null;

        function isPageValid() {
            var results = true;

            function validate(el, val, type) {

                if (!vm.Details || vm.Details[val] == undefined || vm.Details[val] === "") {
                    $(el).addClass('error');

                    results = false;
                    return;
                }

                var value = vm.Details[val].replace(/_|-/g, '');

                if (type == "number" && value.length !== 11 || type == "email" && !value.toLowerCase().match(
                    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
                ) || type == "postcode" && !value.toLowerCase().match(/^[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}$/i)) {
                    $(el).addClass('error');

                    results = false;
                    return;
                }

                $(el).removeClass('error');

                return value;
            }

            validate('.title', 'salutation', 'text');
            validate('.first-name', 'first_Name', 'text');
            validate('.last-name', 'last_Name', 'text');
            validate('.email', 'email', 'email');
            //validate('.job-title', 'Job_Title', 'text');
            //validate('.address-line-1', 'Mailing_Address_1', 'text');
            //validate('.town', 'Mailing_Town', 'text');
            //validate('.postcode', 'Mailing_Post_Code', 'postcode');

            return results;
        }

        function activate() {
            showMessageOverlay('Loading Details');

            getMemberDetails()
        }

        function getMemberDetails() {
            $http.get('/api/pca-profile')
                .then(function (response) {
                    if (response.data) {
                        vm.Details = angular.extend(response.data[0]);
                        if (vm.Details.imageUrl == null) {
                            vm.Details.imageUrl = null;
                        }
                        vm.DetailsCopy = angular.extend({}, vm.Details);
                    }
                }).finally(function () { hideMessageOverlay(); });
        }

        function removeFile(file) {
            if (vm.Details.primaryImageUrl) {
                delete vm.Details.primaryImageUrl;
            }
        }

        function clearFile() {
            if (vm.uploadedFile) {
                vm.uploadedFile = null;
            }
        }

        function uploadFile() {
            var def = $q.defer();
            if (vm.uploadedFile) {
                debugger;
                Upload.upload({
                    url: '/api/mediafile/users/image',
                    data: {
                        file: vm.uploadedFile,
                        fileName: vm.Details.first_Name
                    }
                })
                    .then(function (resp) {
                        // console.log('Success ' + resp.config.data.file.name + 'uploaded. Response: ' + resp.data);
                        debugger;
                        vm.Details.primaryImageUrl = resp.data;
                        vm.Details.imageUrl = resp.data[0].primaryImageUrl;
                        clearFile();
                        def.resolve();
                    }, function (resp) {
                        def.reject(resp.status);
                        console.log('Error status: ' + resp.status);
                    }, function (evt) {
                        //vm.uploadProgressPercentage = parseInt(100.0 * evt.loaded / evt.total);
                        // console.log('progress: ' + progressPercentage + '% ');
                    }) ;
            }
            else {
                def.resolve();
            }
            return def.promise;
        }

        function updateDetails() {

            if (vm.IsPageValid()) {
                debugger;
                if (vm.Working) {
                    return;
                }
                debugger;
                vm.Action = true;
                vm.Working = true;
                showMessageOverlay('Updating profile.....');
                vm.Progress = 'Uploading Image';
                uploadFile()
                    .then(function (files) {
                        debugger;
                        angular.forEach(files, function (file) {
                            vm.Details.Files.push(file);
                        });
                        vm.Progress = 'Saving Form';
                        var postData = angular.extend({}, vm.Details);

                        return $http.post('/api/pca-profile/update-profile', postData)
                            .then((resp) => {
                                if (resp.data.data[0].code === "SUCCESS") {
                                    vm.Message = resp.data.data[0].message;
                                    Swal.fire({
                                        position: 'top-end',
                                        icon: 'success',
                                        title: resp.data.data[0].message,
                                        showConfirmButton: false,
                                        timer: 2500
                                    });
                                    location.reload();
                                }
                                else {
                                    vm.Message = resp.data.data[0].message;
                                }
                            });
                    })
                    .then(function () {
                        return getMemberDetails();
                    })
                    .then(function (response) {
                        vm.Action = false;
                        vm.Working = false;
                        hideMessageOverlay();
                    })
                    .finally(function () {
                        delete vm.Progress;
                        $timeout(function () {
                            vm.Working = null;
                        }, 3000);
                    });
            }
        }

        function setProfileImage(file) {
            vm.ProfileImageFile = file;
        }

        function deleteImage() {
            if (vm.Details.profileImageUrl) {
                vm.DeleteFile = vm.Details.ImageUrl;
                vm.Details.profileImageUrl = '';
            }
            vm.uploadedFile = null;
        }

        function fileNameCheck(filename) {
            var format = /[@#$%^&\\\[\]{};|\/]/;
            var results = false;

            if (format.test(filename)) {
                alert("File Name is INVALID. Please remove following characters from the name of the file name and try again: [ @ # $ % ^ & \ [ ] { } ; | \ / ]");
            }
            else {
                results = true;
            }
            return results;
        }

        //#region Validation
        function postcodeValidation() {
            var postcode = vm.Data.Data['Postcode'];
            postcode = postcode.toUpperCase();
            var postcodeRegex = new RegExp("(GIR 0AA)|((([ABCDEFGHIJKLMNOPRSTUWYZ][0-9][0-9]?)|(([ABCDEFGHIJKLMNOPRSTUWYZ][ABCDEFGHKLMNOPQRSTUVWXY][0-9][0-9]?)|(([ABCDEFGHIJKLMNOPRSTUWYZ][0-9][ABCDEFGHJKSTUW])|([ABCDEFGHIJKLMNOPRSTUWYZ][ABCDEFGHKLMNOPQRSTUVWXY][0-9][ABEHMNPRVWXY])))) [0-9][ABDEFGHJLNPQRSTUWXYZ]{2})$");
            if (postcodeRegex.test(postcode)) {
                vm.PostcodeError = false;
            }
            else {
                vm.PostcodeError = true;
            }
        }
        //#endregion

        $scope.$watch('vm.uploadedFile', function () {
            if (vm.uploadedFile == null || vm.uploadedFile.name == null) {
                return;
            }
            else {
                var filename = vm.uploadedFile.name;
                if (!fileNameCheck(filename)) {
                    clearFile();
                }
                debugger;
                showMessageOverlay('Updating profile image.....');
                uploadFile()
                    .then(function (files) {
                        debugger;
                        angular.forEach(files, function (file) {
                            vm.Details.Files.push(file);
                        });
                        vm.Progress = 'Saving Form';
                        var postData = angular.extend({}, vm.Details);

                        return $http.post('/api/pca-profile/update-profile', postData)
                            .then((resp) => {
                                if (resp.data.data[0].code === "SUCCESS") {
                                    vm.Message = resp.data.data[0].message;
                                    Swal.fire({
                                        position: 'top-end',
                                        icon: 'success',
                                        title: resp.data.data[0].message,
                                        showConfirmButton: false,
                                        timer: 2500
                                    });
                                    window.location.reload();

                                    // Scroll to the top of the page
                                    window.scrollTo(0, 0);
                                }
                                else {
                                    vm.Message = resp.data.data[0].message;
                                }
                            });
                    })
            }
        });

        $scope.$watch(function () {
            if (!vm.Details) {
                return;
            }

            if (!vm.DetailsCopy) {
                vm.DetailsCopy = angular.extend({}, vm.Details);
            }

            var result = angular.equals(vm.Details, vm.DetailsCopy);

            if (!result) {
                vm.ShowControls = true;
            }
        })

        activate();
    }
})();